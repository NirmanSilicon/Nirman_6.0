%% STAGE 10: LABELED EXTERNAL VALIDATION (MESSIDOR-2 / IDRiD)
% Filename: external_validation.m
clc; clear; close all;

rootDir   = fileparts(mfilename('fullpath'));
testDir   = fullfile(rootDir, 'data', 'Messidor-2'); % Expected subfolders: 0, 1, 2, 3, 4
modelPath = fullfile(rootDir, 'models', 'dr_final_model.mat');

addpath(fullfile(rootDir, 'pipeline'));
addpath(fullfile(rootDir, 'integration_and_reporting'));
addpath(fullfile(rootDir, 'segmentation'));
addpath(fullfile(rootDir, 'lesion_detection'));
addpath(fullfile(rootDir, 'quality_assessment'));

imds = imageDatastore(testDir, 'IncludeSubfolders', true, 'LabelSource', 'foldernames');
N = numel(imds.Files);
fprintf('--- RUNNING LABELED EXTERNAL VALIDATION (%d images) ---\n', N);

yTrue = [];
yPred = [];
refScores = [];
refPreds  = [];
rejected  = 0;

for i = 1:N
    imgPath = imds.Files{i};
    trueGrade = str2double(string(imds.Labels(i)));
    report = run_dr_screening(imgPath, modelPath);

    if strcmp(report.status, 'REJECTED')
        rejected = rejected + 1;
        continue;
    end

    yTrue(end+1, 1)     = trueGrade; %#ok<SAGROW>
    yPred(end+1, 1)     = str2double(string(report.drGrade)); %#ok<SAGROW>
    refPreds(end+1, 1)  = logical(report.referableDR); %#ok<SAGROW>
    if isfield(report, 'referableProb')
        refScores(end+1, 1) = report.referableProb; %#ok<SAGROW>
    else
        probs = cell2mat(struct2cell(report.classProbabilities));
        refScores(end+1, 1) = sum(probs(3:5)); %#ok<SAGROW>
    end

    if mod(i, 20) == 0 || i == N
        fprintf('Processed %d/%d images...\n', i, N);
    end
end

% --- COMPUTE CLINICAL METRICS ---
evalCount = numel(yTrue);
acc = mean(yPred == yTrue);

% Quadratic Weighted Kappa
O = confusionmat(yTrue, yPred, 'Order', 0:4);
E = (sum(O, 2) * sum(O, 1)) / max(sum(O(:)), 1);
[I, J] = ndgrid(0:4, 0:4);
W = ((I - J).^2) / 16;
qwk = 1 - (sum(W(:) .* O(:)) / max(sum(W(:) .* E(:)), 1e-12));

% Referable DR (Grade >= 2)
refTrue = yTrue >= 2;
tp = sum(refPreds & refTrue);  fn = sum(~refPreds & refTrue);
tn = sum(~refPreds & ~refTrue); fp = sum(refPreds & ~refTrue);
sens = tp / max(tp + fn, 1);
spec = tn / max(tn + fp, 1);
[~, ~, ~, auc] = perfcurve(refTrue, refScores, true);

fprintf('\n=== EXTERNAL VALIDATION RESULTS ===\n');
fprintf('Total Images     : %d (Rejected by Gatekeeper: %d / %.1f%%)\n', N, rejected, (rejected/N)*100);
fprintf('Evaluated Images : %d\n', evalCount);
fprintf('5-Class Accuracy : %.2f%%\n', acc * 100);
fprintf('Quadratic Kappa  : %.4f\n', qwk);
fprintf('Referable ROC-AUC: %.4f\n', auc);
fprintf('Referable Sens   : %.2f%% (Target > 90%%)\n', sens * 100);
fprintf('Referable Spec   : %.2f%% (Target > 85%%)\n', spec * 100);