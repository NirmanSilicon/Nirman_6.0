%% STAGE 2: BATCH QUALITY ASSESSMENT CALIBRATION
% Filename: batch_quality_assessment.m
% Location: SIH26038_DR_Screening\quality_assessment\batch_quality_assessment.m
clc; clear; close all;

rootDir = 'C:\Users\subhr\MATLAB Drive\SIH26038_DR_Screening';
% Point to the RAW uncropped images to test true camera blur and lighting
rawDir = fullfile(rootDir, 'data', 'APTOS_Raw'); 

imds = imageDatastore(rawDir, 'IncludeSubfolders', true);
% Test a random sample of 20 images to calibrate thresholds
imds = shuffle(imds);
numToTest = min(20, numel(imds.Files));

fprintf('--- STAGE 2: IQA CALIBRATION ---\n');
fprintf('Testing %d raw images...\n\n', numToTest);
fprintf('%-15s | %-12s | %-10s | %-12s | %-10s | %s\n', ...
    'Filename', 'Status', 'Blur Var', 'Illumination', 'Contrast', 'Feedback');
fprintf(repmat('-', 1, 110));
fprintf('\n');

for i = 1:numToTest
    img = imread(imds.Files{i});
    [~, name, ext] = fileparts(imds.Files{i});
    
    % Run the IQA function using default thresholds
    quality = assess_image_quality(img);
    
    fprintf('%-15s | %-12s | %-10.1f | %-12.1f | %-10.1f | %s\n', ...
        [name ext], quality.overallScore, quality.blurScore, ...
        quality.illuminationScore, quality.contrastScore, quality.feedback);
end

fprintf('\n>>> REVIEW THE SCORES ABOVE.\n');
fprintf('>>> If good images are marked UNGRADABLE, lower the config.blurThreshold in assess_image_quality.m\n');