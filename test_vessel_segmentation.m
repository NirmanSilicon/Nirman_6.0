%% STAGE 4: VESSEL SEGMENTATION (PREPROCESSED PIPELINE SIMULATION)
% Filename: test_vessel_segmentation.m
clc; clear; close all;

rootDir = 'C:\Users\subhr\MATLAB Drive\SIH26038_DR_Screening';
rawDir = fullfile(rootDir, 'data', 'APTOS_Raw'); 

% Load a random RAW image
imds = imageDatastore(rawDir, 'IncludeSubfolders', true);
imds = shuffle(imds); 
rawImg = imread(imds.Files{1});
[~, name, ext] = fileparts(imds.Files{1});

% --- DASHBOARD SIMULATION: HIGH-RES PREPROCESSING ---
% A. Auto-Crop
grayMask = rgb2gray(rawImg) > 15; 
props = regionprops(grayMask, 'BoundingBox', 'Area');
if ~isempty(props)
    [~, maxIdx] = max([props.Area]);
    croppedImg = imcrop(rawImg, props(maxIdx).BoundingBox);
else
    croppedImg = rawImg;
end

% B. Extract Green Channel & Apply CLAHE (Keeping High Resolution!)
if size(croppedImg, 3) >= 3
    greenChannel = croppedImg(:, :, 2);
else
    greenChannel = croppedImg;
end
claheImg = adapthisteq(greenChannel, 'NumTiles', [8 8], 'ClipLimit', 0.02);
preprocessedHighRes = repmat(claheImg, [1 1 3]);
% ----------------------------------------------------

% Run the segmentation on the PREPROCESSED image
vesselMask = segment_retinal_vessels(preprocessedHighRes);

% Create visual overlay
overlayImg = preprocessedHighRes;
overlayImg(:,:,1) = preprocessedHighRes(:,:,1) .* uint8(~vesselMask); 
overlayImg(:,:,2) = preprocessedHighRes(:,:,2) | uint8(vesselMask * 255); 
overlayImg(:,:,3) = preprocessedHighRes(:,:,3) .* uint8(~vesselMask); 

% Display
figure('Name', ['High-Res Preprocessed Segmentation: ' name ext], 'Position', [100, 200, 1000, 500]);
subplot(1, 2, 1);
imshow(preprocessedHighRes);
title('Preprocessed High-Res Input');

subplot(1, 2, 2);
imshow(overlayImg);
title('Extracted Vascular Network');

fprintf('Preprocessed vessel extraction complete for %s.\n', [name ext]);