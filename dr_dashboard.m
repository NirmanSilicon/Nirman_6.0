function dr_dashboard()
    % Filename: dr_dashboard.m
    % Location: SIH26038_DR_Screening\dr_dashboard.m
    % Purpose: Comprehensive clinical UI featuring Raw Input, Preprocessed View,
    %          Integrated XAI Heatmap + Multi-Lesion Overlay (with IoU/Dice),
    %          Neovascularization Analysis, Probability Chart, Action Buttons,
    %          and Doctor's AI Reasoning Report.

    clc; close all;

    % 1. Setup Environment & Paths
    rootDir = fileparts(mfilename('fullpath'));
    addpath(fullfile(rootDir, 'quality_assessment'));
    addpath(fullfile(rootDir, 'segmentation'));
    addpath(fullfile(rootDir, 'lesion_detection'));
    addpath(fullfile(rootDir, 'integration_and_reporting'));
    addpath(fullfile(rootDir, 'explainability'));

    % 2. Create the Main UI Window (Expanded width for 3 image views)
    fig = uifigure('Name', 'Diabetic Retinopathy Edge Screening System (SIH26038)', ...
                   'Position', [50, 50, 1320, 750], 'Color', [0.95 0.95 0.95]);

    uilabel(fig, 'Text', 'SIH26038: Clinical Edge Diagnostic Dashboard', ...
        'FontSize', 22, 'FontWeight', 'bold', 'Position', [20, 690, 600, 40], 'FontColor', 'k');

    % Three Image Display Axes
    ax1 = uiaxes(fig, 'Position', [20, 300, 320, 320]);
    title(ax1, '1. Raw Fundus Input', 'Color', 'k'); ax1.XTick = []; ax1.YTick = [];

    ax2 = uiaxes(fig, 'Position', [360, 300, 320, 320]);
    title(ax2, '2. Preprocessed (CLAHE)', 'Color', 'k'); ax2.XTick = []; ax2.YTick = [];

    ax3 = uiaxes(fig, 'Position', [700, 300, 320, 320]);
    title(ax3, '3. XAI Heatmap + Lesion Map', 'Color', 'k'); ax3.XTick = []; ax3.YTick = [];

    % Clinical Output Metric Panel (Right Side)
    panel = uipanel(fig, 'Title', 'Clinical Output', 'Position', [1040, 300, 260, 320], ...
        'FontSize', 14, 'FontWeight', 'bold', 'BackgroundColor', 'white', 'ForegroundColor', 'k');

    lblQuality = uilabel(panel, 'Position', [10, 250, 240, 30], 'Text', 'Quality: Waiting...', 'FontWeight', 'bold', 'FontColor', 'k');
    lblGrade   = uilabel(panel, 'Position', [10, 210, 240, 30], 'Text', 'DR Grade: --', 'FontSize', 16, 'FontWeight', 'bold', 'FontColor', 'blue');
    lblRef     = uilabel(panel, 'Position', [10, 170, 240, 30], 'Text', 'Referable: --', 'FontWeight', 'bold', 'FontColor', 'k');
    lblConf    = uilabel(panel, 'Position', [10, 130, 240, 30], 'Text', 'Confidence: --', 'FontColor', 'k');
    lblMA      = uilabel(panel, 'Position', [10, 90, 240, 30], 'Text', 'Microaneurysms: 0', 'FontColor', [0.8 0 0]);
    lblEx      = uilabel(panel, 'Position', [10, 60, 240, 30], 'Text', 'Exudates: 0', 'FontColor', [0 0.5 0]);
    lblHem     = uilabel(panel, 'Position', [10, 30, 240, 30], 'Text', 'Hemorrhages: 0', 'FontColor', [0.6 0 0.6]);

    % Doctor's Explainable AI Reasoning Report Panel (Bottom Left)
    reportPanel = uipanel(fig, 'Title', 'Doctor''s Explainable AI Report & Clinical Reasoning', ...
        'Position', [20, 80, 990, 200], 'FontSize', 14, 'FontWeight', 'bold', 'BackgroundColor', 'white', 'ForegroundColor', 'k');

    txtReport = uitextarea(reportPanel, 'Position', [10, 10, 970, 150], ...
        'Value', {'System initialized.', 'Awaiting patient image upload for multi-modal verification.'}, ...
        'Editable', 'off', 'FontColor', 'k', 'FontSize', 12, 'BackgroundColor', [1 1 1]);

    % Status & Control Buttons
    lblStatus = uilabel(fig, 'Position', [300, 35, 450, 30], 'Text', 'Loading Neural Engine... Please wait.', 'FontColor', 'blue', 'FontWeight', 'bold');

    btnUpload = uibutton(fig, 'Text', 'Upload Patient Image', 'Position', [20, 20, 250, 50], ...
                         'FontSize', 16, 'FontWeight', 'bold', 'ButtonPushedFcn', @(btn,event) processImage());

    % Shared state (nested functions can read/write these)
    lastResult = []; lastRawImg = []; lastOverlayImg = []; lastFile = '';

    % Patient info (top row)
    uilabel(fig, 'Text', 'Patient ID:', 'Position', [640 700 70 22], 'FontWeight', 'bold');
    edtPID = uieditfield(fig, 'text', 'Position', [712 700 120 22], 'Value', 'P-0001');
    uilabel(fig, 'Text', 'Age:', 'Position', [850 700 35 22], 'FontWeight', 'bold');
    edtAge = uieditfield(fig, 'numeric', 'Position', [888 700 60 22], 'Value', 0, 'Limits', [0 120]);
    lblTime = uilabel(fig, 'Position', [970 700 330 22], 'Text', 'Timestamp: --');

    % Probability chart (bottom right)
    axBars = uiaxes(fig, 'Position', [1040 90 260 190]);
    title(axBars, 'Class Probabilities');

    % Action buttons, disabled until a result exists
    btnExport  = uibutton(fig, 'Text', 'Export PDF Report', 'Position', [770 20 240 50], 'FontSize', 14, 'FontWeight', 'bold', 'Enable', 'off', 'ButtonPushedFcn', @(b,e) exportReport());
    btnConfirm = uibutton(fig, 'Text', 'Confirm', 'Position', [1040 20 125 50], 'FontSize', 14, 'FontWeight', 'bold', 'Enable', 'off', 'ButtonPushedFcn', @(b,e) logDecision('CONFIRMED'));
    btnRefer   = uibutton(fig, 'Text', 'Refer', 'Position', [1175 20 125 50], 'FontSize', 14, 'FontWeight', 'bold', 'Enable', 'off', 'BackgroundColor', [0.1 0.4 0.75], 'FontColor', 'w', 'ButtonPushedFcn', @(b,e) logDecision('REFERRED'));

    drawnow;

    % 3. Load Model
    modelPath = fullfile(rootDir, 'models', 'dr_final_model.mat');
    if exist(modelPath, 'file')
        engine = load(modelPath, 'net', 'classNames');
        engine.classNames = string(engine.classNames);
        lblStatus.Text = 'Neural Engine Loaded & Ready.';
        lblStatus.FontColor = [0 0.5 0];
    else
        lblStatus.Text = 'ERROR: dr_final_model.mat not found!';
        lblStatus.FontColor = 'red';
        return;
    end

    function processImage()
        [file, path] = uigetfile({'*.jpg;*.png;*.jpeg;*.tif', 'Image Files'});
        if isequal(file, 0), return; end
        rawImg = imread(fullfile(path, file));
        if size(rawImg, 3) == 1, rawImg = repmat(rawImg, [1 1 3]); end
        rawImg = rawImg(:, :, 1:3);

        lblStatus.Text = sprintf('Processing %s...', file); lblStatus.FontColor = 'blue';
        cla(ax1); cla(ax2); cla(ax3); cla(axBars);
        btnExport.Enable = 'off'; btnConfirm.Enable = 'off'; btnRefer.Enable = 'off';
        imshow(rawImg, 'Parent', ax1); title(ax1, '1. Raw Fundus Input', 'Color', 'k');
        drawnow;

        try
            % A. Quality Gatekeeper Check
            quality = assess_image_quality(rawImg);
            lblQuality.Text = sprintf('Quality: %s', quality.overallScore);

            if quality.overallScore == "UNGRADABLE"
                lblQuality.FontColor = 'red';
                txtReport.Value = {char(quality.feedback), 'ABORTING INFERENCE: Image failed quality gatekeeper.'};
                lblStatus.Text = 'Pipeline halted by Gatekeeper.';
                return;
            elseif quality.overallScore == "BORDERLINE"
                lblQuality.FontColor = [0.8 0.5 0];
            else
                lblQuality.FontColor = [0 0.6 0];
            end

            % B. Preprocessing Stage
            grayMask = rgb2gray(rawImg) > 15;
            props = regionprops(grayMask, 'BoundingBox', 'Area');
            if ~isempty(props)
                [~, maxIdx] = max([props.Area]);
                croppedImg = imcrop(rawImg, props(maxIdx).BoundingBox);
            else
                croppedImg = rawImg;
            end

            if size(croppedImg, 3) < 3, croppedImg = repmat(croppedImg, [1 1 3]); end
            enhancedUsed = false;
            if quality.overallScore == "BORDERLINE"
                highResImg = enhance_fundus_image(croppedImg);   % denoise + illumination fix + CLAHE
                enhancedUsed = true;
            else
                greenChannel = croppedImg(:, :, 2);
                claheImg = adapthisteq(greenChannel, 'NumTiles', [8 8], 'ClipLimit', 0.02);
                highResImg = repmat(claheImg, [1 1 3]);
            end

            % Model input matching training order (batch_preprocess_aptos.m): Resize 224 -> Green -> CLAHE
            resizedRaw = imresize(croppedImg, [224 224]);
            aiClahe = adapthisteq(resizedRaw(:, :, 2), 'NumTiles', [8 8], 'ClipLimit', 0.02);
            aiInput = repmat(aiClahe, [1 1 3]);

            % Render Preprocessed Image on Axis 2
            imshow(highResImg, 'Parent', ax2); title(ax2, '2. Preprocessed (CLAHE)', 'Color', 'k'); drawnow;

            % C. Computer Vision Lesion, Anatomy & Neovascularization Pipeline
            lblStatus.Text = 'Running CV anatomical mapping & lesion detection...'; drawnow;
            odResult   = localize_optic_disc(highResImg);
            fovResult  = localize_fovea(highResImg, odResult);
            vesselMask = segment_retinal_vessels(highResImg);

            maResult  = detect_microaneurysms(highResImg, vesselMask);
            exResult  = detect_exudates(highResImg, odResult, vesselMask);
            hemResult = detect_hemorrhages(highResImg, vesselMask);
            nvResult  = analyze_neovascularization(vesselMask);

            % --- EXTRACT FOVEAL ROI FOR ENSEMBLING (Training-Matched Order) ---
            cropSize = max(10, round(odResult.radius * 4.0));
            xMin = max(1, round(fovResult.center(1) - cropSize / 2));
            yMin = max(1, round(fovResult.center(2) - cropSize / 2));
            xMax = min(size(croppedImg, 2), xMin + cropSize - 1);
            yMax = min(size(croppedImg, 1), yMin + cropSize - 1);

            if xMax > xMin && yMax > yMin
                foveaCropRaw = croppedImg(yMin:yMax, xMin:xMax, :);
                foveaResized = imresize(foveaCropRaw, [224 224]);
                foveaClahe   = adapthisteq(foveaResized(:, :, 2), 'NumTiles', [8 8], 'ClipLimit', 0.02);
                foveaImg224  = repmat(foveaClahe, [1 1 3]);
            else
                foveaImg224 = aiInput;
            end

            % D. AI Inference & Evidence Integration
            result = integrate_dr_evidence(engine.net, engine.classNames, aiInput, foveaImg224, quality, maResult, exResult, hemResult, [], [], nvResult);

            % Update UI Metric Panels
            lblGrade.Text = sprintf('DR Grade: %s', result.drGrade);
            if result.referableDR
                lblRef.Text = 'Referable: YES'; lblRef.FontColor = 'red';
            else
                lblRef.Text = 'Referable: NO'; lblRef.FontColor = [0 0.6 0];
            end
            lblConf.Text = sprintf('Confidence: %.1f%%', result.confidence * 100);

            probs = cell2mat(struct2cell(result.classProbabilities))';   % 1x5, grades 0..4
            bar(axBars, 0:4, probs * 100);
            ylim(axBars, [0 100]); xlabel(axBars, 'DR Grade'); ylabel(axBars, '%');
            text(axBars, 0:4, probs * 100 + 6, string(round(probs * 100)) + "%", 'HorizontalAlignment', 'center');
            title(axBars, 'Class Probabilities');
            if result.confidence < 0.5
                result.flagForReview = true;
                if result.clinicalWarning == "None"
                    result.clinicalWarning = "Low model confidence (<50%). Specialist review advised.";
                end
            end

            lblMA.Text  = sprintf('Microaneurysms: %d', maResult.count);
            lblEx.Text  = sprintf('Exudates: %d', exResult.count);
            lblHem.Text = sprintf('Hemorrhages: %d', hemResult.count);

            % E. Generate XAI Grad-CAM Heatmap & Spatial Overlap Metrics
            lblStatus.Text = 'Generating Explainability Heatmap...'; drawnow;
            targetClass = categorical(result.drGrade, engine.classNames);
            scoreMap = gradCAM(engine.net, aiInput, targetClass);

            scoreMap = scoreMap - min(scoreMap(:));
            if max(scoreMap(:)) ~= 0
                scoreMap = scoreMap / max(scoreMap(:));
            end

            scoreMapResized = imresize(scoreMap, [size(highResImg, 1), size(highResImg, 2)]);
            xaiMetrics = compute_xai_overlap(scoreMapResized, maResult, exResult, hemResult);

            cmap = jet(255);
            heatmapRGB = ind2rgb(uint8(scoreMapResized * 255), cmap);
            gradOverlay = 0.6 * im2double(highResImg) + 0.4 * heatmapRGB;

            % F. Render Combined XAI Heatmap + Lesion Map on Axis 3
            imshow(gradOverlay, 'Parent', ax3);
            title(ax3, sprintf('3. XAI + Lesions (Dice: %.2f | IoU: %.2f)', xaiMetrics.dice, xaiMetrics.iou), 'Color', 'k');
            hold(ax3, 'on');

            viscircles(ax3, odResult.center, odResult.radius, 'Color', 'y', 'LineWidth', 1);
            viscircles(ax3, fovResult.center, fovResult.radius, 'Color', 'c', 'LineWidth', 1, 'LineStyle', '--');

            if maResult.count > 0
                plot(ax3, maResult.centroids(:, 1), maResult.centroids(:, 2), 'r*', 'MarkerSize', 4);
            end
            if exResult.count > 0
                for i = 1:exResult.count
                    rectangle(ax3, 'Position', exResult.boundingBoxes(i, :), 'EdgeColor', 'g', 'LineWidth', 1.5);
                end
            end
            if hemResult.count > 0
                for i = 1:hemResult.count
                    rectangle(ax3, 'Position', hemResult.boundingBoxes(i, :), 'EdgeColor', 'm', 'LineStyle', '--');
                end
            end
            hold(ax3, 'off');

            tmp = [tempname '.png'];
            exportgraphics(ax3, tmp, 'Resolution', 150);
            lastOverlayImg = imread(tmp); delete(tmp);
            lastResult = result;
            lastResult.patientID = string(edtPID.Value);
            lastResult.age = edtAge.Value;
            lastResult.xaiMetrics = xaiMetrics;
            lastResult.neovascularization = nvResult;
            lastRawImg = rawImg; lastFile = file;
            lblTime.Text = ['Timestamp: ' char(datetime('now', 'Format', 'dd-MMM-yyyy HH:mm'))];
            btnExport.Enable = 'on'; btnConfirm.Enable = 'on'; btnRefer.Enable = 'on';

            % G. Build Doctor's Explainable AI Reasoning Report
            if result.referableDR, refStr = 'REFERABLE'; else, refStr = 'NON-REFERABLE'; end
            if enhancedUsed
                prepLine = 'PREPROCESSING: Adaptive enhancement applied (denoise + illumination normalisation + CLAHE) because quality was BORDERLINE.';
            else
                prepLine = 'PREPROCESSING: Standard green-channel CLAHE.';
            end
            if isfield(result, 'cvAdjustment')
                cvLine = ['CV CHECK: ' char(result.cvAdjustment)];
            else
                cvLine = 'CV CHECK: Lesion evidence integrated.';
            end
            reasoningLines = {
                sprintf('DIAGNOSTIC SUMMARY: Grade %s (%s) with %.1f%% model confidence.', result.drGrade, refStr, result.confidence * 100)
                prepLine
                'AI PIPELINE: Whole-retina + foveal-ROI ensemble with temperature-scaled probabilities.'
                cvLine
                sprintf('BIOMARKERS: %d microaneurysms (red), %d exudates (green), %d hemorrhages (magenta).', maResult.count, exResult.count, hemResult.count)
                ['NEOVASCULARIZATION: ' char(nvResult.summary)]
                ['XAI ALIGNMENT: ' char(xaiMetrics.note)]
                sprintf('IMAGE QUALITY: %s (%s)', quality.overallScore, quality.feedback)
                ['REVIEW FLAG: ' char(result.clinicalWarning)]
                'AI-assisted result. Specialist confirmation required before any clinical action.'
            };
            txtReport.Value = reasoningLines;

            lblStatus.Text = 'Analysis Complete.'; lblStatus.FontColor = [0 0.5 0];

        catch ME
            lblStatus.Text = 'Error during processing.'; lblStatus.FontColor = 'red';
            txtReport.Value = {'RUNTIME ERROR:', char(ME.message)};
        end
    end

    function exportReport()
        [f, p] = uiputfile('*.pdf', 'Save clinical report', ['DR_Report_' char(lastResult.patientID) '.pdf']);
        if isequal(f, 0), return; end
        export_clinical_report(lastResult, lastRawImg, lastOverlayImg, fullfile(p, f));
        lblStatus.Text = ['Report saved: ' f]; lblStatus.FontColor = [0 0.5 0];
    end

    function logDecision(decision)
        logFile = fullfile(rootDir, 'screening_log.csv');
        newFile = ~exist(logFile, 'file');
        fid = fopen(logFile, 'a');
        if newFile
            fprintf(fid, 'Timestamp,PatientID,Age,File,AIGrade,Confidence,Referable,Flagged,Decision\n');
        end
        fprintf(fid, '%s,%s,%d,%s,%s,%.3f,%d,%d,%s\n', char(datetime('now')), char(lastResult.patientID), ...
            lastResult.age, lastFile, char(lastResult.drGrade), lastResult.confidence, ...
            lastResult.referableDR, lastResult.flagForReview, decision);
        fclose(fid);
        lblStatus.Text = ['Decision logged: ' decision]; lblStatus.FontColor = [0 0.5 0];
    end
end