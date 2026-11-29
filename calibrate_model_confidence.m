function calibratedScores = calibrate_model_confidence(rawScores, temperature)
% Filename: calibrate_model_confidence.m
% Purpose: Applies Temperature Scaling to soften overconfident AI predictions.

if nargin < 2
    temperature = 1.5; % Standard calibration constant
end

% Approximate logits from softmax scores
logits = log(rawScores + eps);

% Scale logits by temperature
scaledLogits = logits / temperature;

% Re-apply softmax
calibratedScores = exp(scaledLogits) ./ sum(exp(scaledLogits));
end