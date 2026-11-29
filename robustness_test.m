%% STAGE 11: SYSTEM ROBUSTNESS TEST
% Filename: robustness_test.m
clc; clear; close all;

rootDir = 'C:\Users\subhr\MATLAB Drive\SIH26038_DR_Screening';
rawDir = fullfile(rootDir, 'data', 'APTOS_Raw'); 
addpath(fullfile(rootDir, 'quality_assessment'));

imds = imageDatastore(rawDir, 'IncludeSubfolders', true);
imds = shuffle(imds);
origImg = imread(imds.Files{1});

% 1. Baseline Quality
qOrig = assess_image_quality(origImg);

% 2. Inject Severe Motion Blur
h = fspecial('motion', 25, 45);
blurredImg = imfilter(origImg, h);
qBlur = assess_image_quality(blurredImg);

% 3. Inject Low-Light Noise
darkImg = imnoise(origImg * 0.4, 'salt & pepper', 0.05);
qDark = assess_image_quality(darkImg);

% Visualization
figure('Name', 'Gatekeeper Robustness Test', 'Position', [100, 200, 1200, 400]);
subplot(1,3,1); imshow(origImg); title(sprintf('Original: %s', qOrig.overallScore));
subplot(1,3,2); imshow(blurredImg); title(sprintf('Motion Blur: %s', qBlur.overallScore));
subplot(1,3,3); imshow(darkImg); title(sprintf('Low Light+Noise: %s', qDark.overallScore));

fprintf('Robustness Test Complete: The Gatekeeper should flag columns 2 and 3.\n');