%% STAGE 8: GRAD-CAM VISUALIZATION SCRIPT
% Filename: test_gradcam.m
% Location: SIH26038_DR_Screening\explainability\test_gradcam.m
clc; clear; close all;

% Setup paths
rootDir = 'C:\Users\subhr\MATLAB Drive\SIH26038_DR_Screening';
rawDir = fullfile(rootDir, 'data', 'APTOS_Raw'); 
modelPath = fullfile(rootDir, 'models', 'dr_final_model.mat');

% 1. Load the Engine
fprintf('Loading Neural Engine...\n');
load(modelPath, 'net', 'classNames');

% 2. Load a random RAW image
imds = imageDatastore(rawDir, 'IncludeSubfolders', true);
imds = shuffle(imds); 
rawImg = imread(imds.Files{1});
[~, name, ext] = fileparts(imds.Files{1});

% 3. Dashboard-style Preprocessing (Crop, CLAHE, Resize to 224x224)
grayMask = rgb2gray(rawImg) > 15; 
props = regionprops(grayMask, 'BoundingBox', 'Area');
if ~isempty(props)
    [~, maxIdx] = max([props.Area]);
    croppedImg = imcrop(rawImg, props(maxIdx).BoundingBox);
else
    croppedImg = rawImg;
end

if size(croppedImg, 3) >= 3
    greenChannel = croppedImg(:, :, 2);
else
    greenChannel = croppedImg;
end
claheImg = adapthisteq(greenChannel, 'NumTiles', [8 8], 'ClipLimit', 0.02);
preprocessedHighRes = repmat(claheImg, [1 1 3]);
aiInput = imresize(preprocessedHighRes, [224, 224]);

% 4. Generate Grad-CAM
fprintf('Generating Explainability Heatmap for %s...\n', [name ext]);
gradResult = generate_gradcam(net, classNames, aiInput);

% 5. Visualization
figure('Name', ['Grad-CAM Explainability: ' name ext], 'Position', [100, 200, 900, 450]);

subplot(1, 2, 1);
imshow(aiInput);
title('Preprocessed Input (224x224)');

subplot(1, 2, 2);
imshow(gradResult.overlay);
title(sprintf('Grad-CAM | Grade: %s | Conf: %.1f%%', ...
    gradResult.predictedClass, gradResult.confidence * 100));

fprintf('Grad-CAM complete. The red/orange areas indicate the pixels that drove the AI decision.\n');