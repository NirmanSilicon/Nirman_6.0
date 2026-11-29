%% SIH26038 RESNET-50 TRAINING SCRIPT (Early-Stopping & Class Weighting)
clc; clear; close all;

% 1. Load the Preprocessed Datastore
rootDir = 'C:\Users\subhr\MATLAB Drive\SIH26038_DR_Screening';
prepDir = fullfile(rootDir, 'data', 'APTOS_Preprocessed');
modelDir = fullfile(rootDir, 'models');
if ~exist(modelDir, 'dir'), mkdir(modelDir); end
imds = imageDatastore(prepDir, 'IncludeSubfolders', true, 'LabelSource', 'foldernames');
numClasses = numel(categories(imds.Labels));

% 2. Split Data: 70% Train, 15% Validation, 15% Test
fprintf('Splitting dataset into 70%% Train, 15%% Validation, 15%% Test...\n');
rng(42); % FIXED SEED so the split is reproducible
[imdsTrain, imdsVal, imdsTest] = splitEachLabel(imds, 0.7, 0.15, 0.15, 'randomize');
% Save the exact split so evaluate_resnet.m uses the same held-out test set
trainFiles = imdsTrain.Files; trainLabels = imdsTrain.Labels;
valFiles = imdsVal.Files; valLabels = imdsVal.Labels;
testFiles = imdsTest.Files; testLabels = imdsTest.Labels;
save(fullfile(modelDir, 'data_split.mat'), 'trainFiles','trainLabels','valFiles','valLabels','testFiles','testLabels');

% 3. Calculate Inverse Frequency Class Weights
% This prevents the model from ignoring the minority classes (Grades 1, 3, 4)
labelCounts = countEachLabel(imdsTrain);
totalTrainImages = sum(labelCounts.Count);
% Formula: Total Images / (Number of Classes * Images in Specific Class)
classWeights = totalTrainImages ./ (numClasses * labelCounts.Count);

fprintf('\nClass Distribution & Computed Weights:\n');
for i = 1:numClasses
    fprintf('Grade %s: %4d images | Weight: %.2f\n', ...
        string(labelCounts.Label(i)), labelCounts.Count(i), classWeights(i));
end
fprintf('\n');

% 4. Live Augmentation (Overfitting Prevention)
imageAugmenter = imageDataAugmenter( ...
    'RandXReflection', true, ...
    'RandYReflection', true, ...
    'RandRotation', [-10 10]);

inputSize = [224 224 3];
augimdsTrain = augmentedImageDatastore(inputSize(1:2), imdsTrain, 'DataAugmentation', imageAugmenter);
augimdsVal = augmentedImageDatastore(inputSize(1:2), imdsVal); 
augimdsTest = augmentedImageDatastore(inputSize(1:2), imdsTest); 

% 5. Load and Modify ResNet-50 
fprintf('Loading ResNet-50 architecture...\n');
net = resnet50;
lgraph = layerGraph(net);

% Swap out the final layers
newFCLayer = fullyConnectedLayer(numClasses, 'Name', 'new_fc', ...
    'WeightLearnRateFactor', 10, 'BiasLearnRateFactor', 10);
lgraph = replaceLayer(lgraph, 'fc1000', newFCLayer);

% Apply the computed weights to the new classification layer
newClassLayer = classificationLayer('Name', 'new_classoutput', ...
    'Classes', labelCounts.Label, ...
    'ClassWeights', classWeights);
lgraph = replaceLayer(lgraph, 'ClassificationLayer_fc1000', newClassLayer);

% 6. Define Training Options & Failsafe
options = trainingOptions('sgdm', ...
    'MiniBatchSize', 32, ...
    'MaxEpochs', 20, ...
    'InitialLearnRate', 1e-4, ...
    'Shuffle', 'every-epoch', ...
    'ValidationData', augimdsVal, ...
    'ValidationFrequency', 50, ...
    'ValidationPatience', 4, ... % FAILSAFE: Halts training if validation accuracy flatlines
    'Verbose', false, ...
    'Plots', 'training-progress', ...
    'ExecutionEnvironment', 'auto'); 

% 7. Train the Network
fprintf('Training starting. A progress plot will open momentarily...\n');
[dr_net, info] = trainNetwork(augimdsTrain, lgraph, options);

% 8. Evaluate on the 15% Test Set
fprintf('\nEvaluating on unseen Test Set...\n');
YPred = classify(dr_net, augimdsTest);
YTest = imdsTest.Labels;
accuracy = sum(YPred == YTest)/numel(YTest);
fprintf('Final Test Accuracy: %.2f%%\n', accuracy * 100);

% 9. Save the Final Model
net = dr_net;
classNames = categories(imdsTrain.Labels);
save(fullfile(modelDir, 'dr_final_model.mat'), 'net', 'classNames');
fprintf('\nPipeline Engine Saved: dr_final_model.mat is ready for the live dashboard.\n');