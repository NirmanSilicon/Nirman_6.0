%% STAGE 12: ABLATION STUDY (AI vs. AI+CV)
% Filename: ablation_test.m
clc; clear;

fprintf('--- ABLATION STUDY: CLINICAL SAFETY NET ---\n');

% Simulate AI predicting Grade 0 (Healthy) with high confidence
aiPredictedGrade = "0";
aiConfidence = 0.92;

% Simulate CV pipeline finding severe pathology
mockMAs = 35;
mockExudates = 15;

fprintf('AI-Only Pipeline Diagnosis: Grade %s (Confidence: %.1f%%)\n', aiPredictedGrade, aiConfidence*100);
fprintf('Clinical Action: Send patient home.\n\n');

% Apply Stage 7 Integration Logic
flagForReview = false;
clinicalWarning = "None";

if aiPredictedGrade == "0" && (mockMAs > 25 || mockExudates > 10)
    flagForReview = true;
    clinicalWarning = "AI/CV Mismatch: AI predicts Grade 0, but high lesion count detected. Human review strongly advised.";
end

fprintf('AI+CV Pipeline Diagnosis: Grade %s\n', aiPredictedGrade);
fprintf('Lesion Count -> MAs: %d, Exudates: %d\n', mockMAs, mockExudates);
fprintf('System Flag: %d\n', flagForReview);
fprintf('Clinical Action: %s\n', clinicalWarning);