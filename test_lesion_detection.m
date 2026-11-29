%% STAGE 5: LESION DETECTION INTEGRATION SCRIPT (UPDATED)
% Filename: test_lesion_detection.m
clc; clear; close all;

rootDir = 'C:\Users\subhr\MATLAB Drive\SIH26038_DR_Screening';
rawDir = fullfile(rootDir, 'data', 'APTOS_Raw'); 
addpath(fullfile(rootDir, 'segmentation')); 
addpath(fullfile(rootDir, 'lesion_detection')); 

imds = imageDatastore(rawDir, 'IncludeSubfolders', true);
imds = shuffle(imds); 
rawImg = imread(imds.Files{1});
[~, name, ext] = fileparts(imds.Files{1});

% 1. Preprocessing
grayMask = rgb2gray(rawImg) > 15; 
props = regionprops(grayMask, 'BoundingBox', 'Area');
if ~isempty(props)
    [~, maxIdx] = max([props.Area]);
    croppedImg = imcrop(rawImg, props(maxIdx).BoundingBox);
else
    croppedImg = rawImg;
end
greenChannel = croppedImg(:, :, 2);
claheImg = adapthisteq(greenChannel, 'NumTiles', [8 8], 'ClipLimit', 0.02);
preprocessedHighRes = repmat(claheImg, [1 1 3]);

% 2. Anatomy & Vessels
odResult = localize_optic_disc(preprocessedHighRes);
fovResult = localize_fovea(preprocessedHighRes, odResult);
vesselMask = segment_retinal_vessels(preprocessedHighRes);

% 3. Lesion Detection
maResult = detect_microaneurysms(preprocessedHighRes, vesselMask);
exResult = detect_exudates(preprocessedHighRes, odResult, vesselMask);
hemResult = detect_hemorrhages(preprocessedHighRes, vesselMask);

% 4. Visualization
figure('Name', ['Lesion Detection: ' name ext], 'Position', [100, 100, 800, 800]);
imshow(preprocessedHighRes);
hold on;

viscircles(odResult.center, odResult.radius, 'Color', 'y', 'LineWidth', 1);
viscircles(fovResult.center, fovResult.radius, 'Color', 'c', 'LineWidth', 1, 'LineStyle', '--');

if maResult.count > 0, plot(maResult.centroids(:,1), maResult.centroids(:,2), 'r*', 'MarkerSize', 4); end
if exResult.count > 0
    for i = 1:exResult.count, rectangle('Position', exResult.boundingBoxes(i,:), 'EdgeColor', 'g', 'LineWidth', 1.5); end
end
if hemResult.count > 0
    for i = 1:hemResult.count, rectangle('Position', hemResult.boundingBoxes(i,:), 'EdgeColor', 'm', 'LineStyle', '--'); end
end

title(sprintf('MAs (Red): %d | Exudates (Green): %d | Hemorrhages (Magenta): %d', ...
    maResult.count, exResult.count, hemResult.count));
hold off;