function clinicalReport = run_dr_screening(imgPath, modelPath, temperature, refThresh)
% Filename: run_dr_screening.m
% Location: SIH26038_DR_Screening\pipeline\run_dr_screening.m
% Purpose: The headless master pipeline for automated batch processing.

if nargin < 3, temperature = []; end
if nargin < 4, refThresh   = []; end

rawImg = imread(imgPath);
if size(rawImg, 3) == 1
    rawImg = repmat(rawImg, [1 1 3]);
end
rawImg = rawImg(:, :, 1:3);

load(modelPath, 'net', 'classNames');
classNames = string(classNames);

% 1. Gatekeeper
quality = assess_image_quality(rawImg);
if quality.overallScore == "UNGRADABLE"
    clinicalReport.status = 'REJECTED';
    clinicalReport.quality = quality;
    return;
end

% 2. Preprocessing (High-res for CV, Training-matched order for AI)
grayMask = rgb2gray(rawImg) > 15;
props = regionprops(grayMask, 'BoundingBox', 'Area');
if ~isempty(props)
    [~, maxIdx] = max([props.Area]);
    croppedImg = imcrop(rawImg, props(maxIdx).BoundingBox);
else
    croppedImg = rawImg;
end
if size(croppedImg, 3) < 3
    croppedImg = repmat(croppedImg, [1 1 3]);
end

if quality.overallScore == "BORDERLINE"
    highResImg = enhance_fundus_image(croppedImg);
else
    claheImg = adapthisteq(croppedImg(:, :, 2), 'NumTiles', [8 8], 'ClipLimit', 0.02);
    highResImg = repmat(claheImg, [1 1 3]);
end

% Match batch_preprocess_aptos.m order: Resize 224 -> Green -> CLAHE
resizedRaw = imresize(croppedImg, [224, 224]);
aiClahe = adapthisteq(resizedRaw(:, :, 2), 'NumTiles', [8 8], 'ClipLimit', 0.02);
aiInput = repmat(aiClahe, [1 1 3]);

% 3. CV Pipeline & Foveal ROI
odResult   = localize_optic_disc(highResImg);
fovResult  = localize_fovea(highResImg, odResult);
vesselMask = segment_retinal_vessels(highResImg);

maResult  = detect_microaneurysms(highResImg, vesselMask);
exResult  = detect_exudates(highResImg, odResult, vesselMask);
hemResult = detect_hemorrhages(highResImg, vesselMask);

% Extract Foveal ROI (training-matched order)
cropSize = max(10, round(odResult.radius * 4.0));
xMin = max(1, round(fovResult.center(1) - cropSize / 2));
yMin = max(1, round(fovResult.center(2) - cropSize / 2));
xMax = min(size(croppedImg, 2), xMin + cropSize - 1);
yMax = min(size(croppedImg, 1), yMin + cropSize - 1);

if xMax > xMin && yMax > yMin
    foveaCropRaw = croppedImg(yMin:yMax, xMin:xMax, :);
    foveaResized = imresize(foveaCropRaw, [224, 224]);
    foveaClahe   = adapthisteq(foveaResized(:, :, 2), 'NumTiles', [8 8], 'ClipLimit', 0.02);
    foveaImg224  = repmat(foveaClahe, [1 1 3]);
else
    foveaImg224 = aiInput;
end

% 4. AI & Evidence Integration
clinicalReport = integrate_dr_evidence(net, classNames, aiInput, foveaImg224, ...
    quality, maResult, exResult, hemResult, temperature, refThresh);

clinicalReport.status = 'SUCCESS';
clinicalReport.annotatedImage = generate_annotated_retina(highResImg, odResult, fovResult, maResult, exResult, hemResult);
end