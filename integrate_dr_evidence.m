function result = integrate_dr_evidence(net, classNames, img224, foveaImg224, quality, maResult, exResult, hemResult, temperature, refThresh)
    % Filename: integrate_dr_evidence.m
    % Location: SIH26038_DR_Screening\integration_and_reporting\integrate_dr_evidence.m
    % Purpose: Fuses Dual-AI inference (Whole + Fovea), applies configurable Temperature Scaling,
    %          enforces CV-driven probabilistic weighting, and applies a tuned Referable-DR threshold.

    if nargin < 9 || isempty(temperature), temperature = 1.8; end % Replace 1.8 with fitted T* after running ablation
    if nargin < 10 || isempty(refThresh),  refThresh   = 0.50; end % Replace 0.50 with tuned threshold

    classNames = string(classNames);

    % --- STEP 1: FOVEAL ROI ENSEMBLING ---
    % Give the network two perspectives: the global context and the macular details
    [~, scoresWhole] = classify(net, img224);
    [~, scoresFovea] = classify(net, foveaImg224);

    % Average the predictions
    rawScores = (scoresWhole + scoresFovea) / 2;

    % --- STEP 2: TEMPERATURE SCALING ---
    % Smooth out the softmax distribution to prevent overconfident guessing
    logits = log(rawScores + eps);
    scaledLogits = logits / temperature;
    calibScores = exp(scaledLogits) ./ sum(exp(scaledLogits));

    % --- STEP 3: CV-DRIVEN PROBABILISTIC WEIGHTING ---
    % Mathematically punish predictions that contradict the physical lesion count
    totalLesions = maResult.count + exResult.count + hemResult.count;
    severeLesions = exResult.count + (hemResult.count * 2); % Hemorrhages carry more clinical weight

    idx0 = find(classNames == "0");
    idx1 = find(classNames == "1");
    idx2 = find(classNames == "2");
    idx3 = find(classNames == "3");
    idx4 = find(classNames == "4");

    cvNote = "No lesion-based adjustment applied (lesion counts in normal range)";
    if severeLesions > 100
        % Massive pathology: It is physically impossible to be Grade 0 or 1
        cvNote = "Very high lesion load: Grade 0/1 probabilities suppressed";
        calibScores(idx0) = calibScores(idx0) * 0.001;
        calibScores(idx1) = calibScores(idx1) * 0.05;
    elseif severeLesions > 30 || totalLesions > 50
        % Moderate pathology: Highly unlikely to be Grade 0
        cvNote = "Moderate lesion load: Grade 0 probability reduced";
        calibScores(idx0) = calibScores(idx0) * 0.1;
    elseif totalLesions == 0
        % Zero lesions detected: Extremely unlikely to be severe DR
        cvNote = "No lesions detected: Grade 3/4 probabilities reduced";
        calibScores(idx3) = calibScores(idx3) * 0.1;
        calibScores(idx4) = calibScores(idx4) * 0.01;
    end

    % Re-normalize probabilities so they add up to 100%
    calibScores = calibScores / sum(calibScores);

    % --- PACKAGE FINAL RESULTS ---
    [maxScore, maxIdx] = max(calibScores);
    result.drGrade = string(classNames(maxIdx));
    result.confidence = maxScore;

    result.classProbabilities = struct();
    for i = 1:length(classNames)
        result.classProbabilities.(char("Grade_" + string(classNames(i)))) = calibScores(i);
    end

    refProb = calibScores(idx2) + calibScores(idx3) + calibScores(idx4);
    result.referableProb = refProb;
    result.referableDR = (refProb >= refThresh) || ismember(result.drGrade, ["2", "3", "4"]);
    result.cvAdjustment = cvNote;

    result.lesions.microaneurysms = maResult.count;
    result.lesions.exudates = exResult.count;
    result.lesions.hemorrhages = hemResult.count;
    result.quality = quality;

    % --- SAFETY NET ---
    result.flagForReview = false;
    result.clinicalWarning = "None";
    if result.drGrade == "0" && (maResult.count > 15 || exResult.count > 5 || hemResult.count > 5)
        result.flagForReview = true;
        result.clinicalWarning = "AI/CV Mismatch: AI predicts Grade 0, but lesions detected. Review advised.";
    elseif quality.overallScore == "BORDERLINE"
        result.flagForReview = true;
        result.clinicalWarning = "Image quality is borderline. AI prediction may be degraded.";
    end
end