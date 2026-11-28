%% STAGE 1: RESNET EVALUATION & CLINICAL METRICS
% Filename: evaluate_resnet.m
% Location: SIH26038_DR_Screening\classification\evaluate_resnet.m
% Purpose: Evaluate the saved ResNet-50 model on multiclass and binary (Referable DR) metrics.
clc; clear; close all;

%% 1. Configuration & Loading
fprintf('--- STAGE 1: MODEL EVALUATION ---\n');

% --- UPDATED DIRECTORIES ---
rootDir = 'C:\Users\subhr\MATLAB Drive\SIH26038_DR_Screening';
modelPath = fullfile(rootDir, 'models', 'dr_final_model.mat');
prepDir = fullfile(rootDir, 'data', 'APTOS_Preprocessed');
% ---------------------------

% Load the trained model
if exist(modelPath, 'file')
    fprintf('Loading %s...\n', modelPath);
    load(modelPath, 'net', 'classNames');
else
    error('Model not found at %s. Ensure dr_final_model.mat is in the models folder.', modelPath);
end

%% 2. Recreate Test Datastore
% Uses the exact split saved by train_resnet.m (no leakage). Re-run train_resnet.m first.
splitPath = fullfile(rootDir, 'models', 'data_split.mat');
if ~exist(splitPath, 'file')
    error('data_split.mat not found. Re-run train_resnet.m (fixed-seed version) to create it.');
end
S = load(splitPath, 'testFiles', 'testLabels');
imdsTest = imageDatastore(S.testFiles, 'Labels', S.testLabels);

inputSize = [224 224 3];
augimdsTest = augmentedImageDatastore(inputSize(1:2), imdsTest);

%% 3. Perform Inference
fprintf('Running inference on %d test images...\n', numel(imdsTest.Files));
[YPred, YScores] = classify(net, augimdsTest);
YTest = imdsTest.Labels;

%% 4. Multiclass Evaluation (0-4)
fprintf('\n--- MULTICLASS METRICS (0-4) ---\n');
confMat = confusionmat(YTest, YPred);
figure('Name', 'Multiclass Confusion Matrix');
confusionchart(confMat, classNames, 'Title', 'Diabetic Retinopathy 5-Class Grade');

% Calculate per-class metrics
numClasses = numel(classNames);
precision = zeros(numClasses, 1);
recall = zeros(numClasses, 1);
f1Score = zeros(numClasses, 1);

for i = 1:numClasses
    TP = confMat(i,i);
    FP = sum(confMat(:,i)) - TP;
    FN = sum(confMat(i,:)) - TP;
    
    precision(i) = TP / max((TP + FP), 1);
    recall(i) = TP / max((TP + FN), 1);
    f1Score(i) = 2 * (precision(i) * recall(i)) / max((precision(i) + recall(i)), eps);
    
    fprintf('Grade %s | Precision: %.2f | Recall (Sens): %.2f | F1: %.2f\n', ...
        string(classNames(i)), precision(i), recall(i), f1Score(i));
end

overallAccuracy = sum(diag(confMat)) / sum(confMat(:));
fprintf('Overall Accuracy: %.2f%%\n', overallAccuracy * 100);

%% 5. Binary Clinical Evaluation (Referable DR)
% Definition: 
% Non-Referable DR = Levels 0, 1
% Referable DR     = Levels 2, 3, 4
fprintf('\n--- CLINICAL BINARY METRICS (REFERABLE DR) ---\n');
fprintf('SIH Target: Sensitivity > 90%%, Specificity > 85%%\n\n');

isReferable_Test = ismember(string(YTest), ["2", "3", "4"]);
isReferable_Pred = ismember(string(YPred), ["2", "3", "4"]);

% Calculate True Positives, False Positives, True Negatives, False Negatives
TP_ref = sum(isReferable_Pred & isReferable_Test);
TN_ref = sum(~isReferable_Pred & ~isReferable_Test);
FP_ref = sum(isReferable_Pred & ~isReferable_Test);
FN_ref = sum(~isReferable_Pred & isReferable_Test);

% Calculate Binary Metrics
sensitivity_ref = TP_ref / max((TP_ref + FN_ref), 1);
specificity_ref = TN_ref / max((TN_ref + FP_ref), 1);
accuracy_ref    = (TP_ref + TN_ref) / numel(YTest);

fprintf('Referable DR Sensitivity : %.2f%%\n', sensitivity_ref * 100);
fprintf('Referable DR Specificity : %.2f%%\n', specificity_ref * 100);
fprintf('Referable DR Accuracy    : %.2f%%\n', accuracy_ref * 100);

% Visualization of Binary Performance
figure('Name', 'Referable DR Confusion Matrix');
binaryConfMat = [TN_ref, FP_ref; FN_ref, TP_ref];
confusionchart(binaryConfMat, {'Non-Referable (0-1)', 'Referable (2-4)'}, ...
    'Title', 'Referable DR Screening Performance');

if sensitivity_ref >= 0.90 && specificity_ref >= 0.85
    fprintf('\n>>> SUCCESS: Model MEETS the SIH Referable DR target metrics! <<<\n');
else
    fprintf('\n>>> NOTE: Model does NOT YET meet the >90%% Sens / >85%% Spec SIH targets.\n');
    fprintf('>>> This is expected for an uncalibrated ResNet baseline.\n');
    fprintf('>>> Subsequent lesion-integration layers will boost this score.\n');
end