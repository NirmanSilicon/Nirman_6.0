function NavikaranaDashboard()
% NAVIKARANADASHBOARD Interactive clinical review prototype for NAVIKARANA.
    cfg = navikarana_config();
    state.imagePath = '';
    state.res = [];
    state.reviewTic = [];

    fig = uifigure('Name', 'NAVIKARANA — DR Screening Prototype', 'Position', [80 80 1220 720]);
    gl = uigridlayout(fig, [3, 3]);
    gl.RowHeight   = {45, '1x', 190};
    gl.ColumnWidth = {'1x', '1x', 330};

    % Top Banner & Controls
    topPanel = uipanel(gl);
    topPanel.Layout.Row = 1; topPanel.Layout.Column = [1 3];
    topGl = uigridlayout(topPanel, [1, 5]);
    topGl.ColumnWidth = {130, 130, 26, '1x', 280};

    btnLoad    = uibutton(topGl, 'Text', 'Load Image', 'FontWeight', 'bold', 'ButtonPushedFcn', @onLoad);
    btnAnalyze = uibutton(topGl, 'Text', 'Analyze', 'FontWeight', 'bold', 'Enable', 'off', 'ButtonPushedFcn', @onAnalyze);
    qLamp      = uilamp(topGl, 'Color', [0.6 0.6 0.6]);
    lblStatus  = uilabel(topGl, 'Text', 'Load a fundus image to begin.', 'FontWeight', 'bold');
    lblDisc    = uilabel(topGl, 'Text', 'Research prototype: not a medical diagnosis', ...
                         'HorizontalAlignment', 'right', 'FontColor', [0.75 0.15 0.15], 'FontWeight', 'bold'); %#ok<NASGU>

    % Image Panels (Middle Row)
    axRaw = uiaxes(gl); axRaw.Layout.Row = 2; axRaw.Layout.Column = 1;
    title(axRaw, 'Raw / Cropped + Disc & Fovea'); axis(axRaw, 'off');

    axCam = uiaxes(gl); axCam.Layout.Row = 2; axCam.Layout.Column = 2;
    title(axCam, 'Grad-CAM Explainability Overlay'); axis(axCam, 'off');

    % Right Result Panel
    resPanel = uipanel(gl, 'Title', 'AI Screening Result');
    resPanel.Layout.Row = 2; resPanel.Layout.Column = 3;
    txtResult = uitextarea(resPanel, 'Position', [10 10 305 420], 'Editable', 'off', 'FontSize', 12);

    % Bottom Row: Enhanced Preview + Doctor Sign-off Panel
    axEnh = uiaxes(gl); axEnh.Layout.Row = 3; axEnh.Layout.Column = 1;
    title(axEnh, 'Enhanced Green Channel (CLAHE)'); axis(axEnh, 'off');

    docPanel = uipanel(gl, 'Title', 'Ophthalmologist Verification');
    docPanel.Layout.Row = 3; docPanel.Layout.Column = [2 3];
    docGl = uigridlayout(docPanel, [3, 3]);
    docGl.RowHeight = {30, '1x', 35}; docGl.ColumnWidth = {140, 220, '1x'};

    uilabel(docGl, 'Text', 'Confirm / Change Grade:', 'FontWeight', 'bold');
    ddGrade = uidropdown(docGl, 'Items', cfg.classNames, 'ItemsData', 0:4, 'Value', 0);
    btnSave = uibutton(docGl, 'Text', 'Save Decision & Report', 'FontWeight', 'bold', ...
                       'Enable', 'off', 'ButtonPushedFcn', @onSave);

    uilabel(docGl, 'Text', 'Doctor Notes:', 'FontWeight', 'bold');
    txtNotes = uitextarea(docGl); txtNotes.Layout.Column = [2 3];
    lblSaveMsg = uilabel(docGl, 'Text', ''); lblSaveMsg.Layout.Column = [1 3];

    % --- Callbacks ---
    function onLoad(~, ~)
        [f, p] = uigetfile({'*.png;*.jpg;*.jpeg;*.tif', 'Fundus Images'}, 'Select Fundus Image', cfg.aptosRawDir);
        if isequal(f, 0), return; end
        state.imagePath = fullfile(p, f);
        try
            img = imread(state.imagePath);
            cla(axRaw); imshow(img, 'Parent', axRaw); title(axRaw, 'Raw Fundus Image');
            cla(axCam); cla(axEnh); txtResult.Value = {''};
            qLamp.Color = [0.6 0.6 0.6];
            lblStatus.Text = ['Loaded: ' f];
            btnAnalyze.Enable = 'on'; btnSave.Enable = 'off'; lblSaveMsg.Text = '';
        catch ME
            uialert(fig, ME.message, 'Invalid Image File');
        end
    end

    function onAnalyze(~, ~)
        d = uiprogressdlg(fig, 'Title', 'Analyzing...', 'Message', 'Running NAVIKARANA pipeline...', 'Indeterminate', 'on');
        try
            res = run_pipeline(state.imagePath, cfg);
            state.res = res;
            state.reviewTic = tic;
            close(d);

            if strcmpi(res.iqa.status, 'Reject')
                qLamp.Color = [0.9 0.1 0.1];
                lblStatus.Text = ['REJECTED: ' res.iqa.reason];
                txtResult.Value = {['Quality: ' res.iqa.status], res.iqa.reason};
                btnSave.Enable = 'on';
                return;
            elseif strcmpi(res.iqa.status, 'Borderline')
                qLamp.Color = [0.95 0.65 0.1];
            else
                qLamp.Color = [0.1 0.8 0.2];
            end
            lblStatus.Text = sprintf('%s (%.2f s)', res.iqa.status, res.processingTime);

            % Show Cropped + Disc/Fovea
            imshow(res.croppedImg, 'Parent', axRaw); hold(axRaw, 'on');
            if ~any(isnan(res.disc.center))
                viscircles(axRaw, res.disc.center, res.disc.radius, 'Color', 'y');
            end
            if ~any(isnan(res.fovea.center))
                plot(axRaw, res.fovea.center(1), res.fovea.center(2), 'r+', 'MarkerSize', 14, 'LineWidth', 2);
            end
            hold(axRaw, 'off'); title(axRaw, 'Cropped + Disc (Yellow) & Fovea (Red +)');

            % Show Grad-CAM & Enhanced
            imshow(res.gradcamImg, 'Parent', axCam); title(axCam, 'Grad-CAM Attention Overlay');
            imshow(res.enhImg, 'Parent', axEnh);     title(axEnh, 'Enhanced Green Channel (CLAHE)');

            % Populate Result Text
            refTxt = 'NO (Non-Referable)';
            if res.isReferable, refTxt = 'YES (Referable DR - Grade 2+)'; end
            lines = { ...
                sprintf('Predicted Grade: %s', res.gradeLabel), ...
                sprintf('Referable DR:    %s', refTxt), ...
                sprintf('Referable Score: %.1f%%', res.referableScore * 100), ...
                '--- Class Probabilities ---', ...
                sprintf('  0 No DR:         %.1f%%', res.probs(1)*100), ...
                sprintf('  1 Mild:          %.1f%%', res.probs(2)*100), ...
                sprintf('  2 Moderate:      %.1f%%', res.probs(3)*100), ...
                sprintf('  3 Severe:        %.1f%%', res.probs(4)*100), ...
                sprintf('  4 Proliferative: %.1f%%', res.probs(5)*100), ...
                '--- Warnings ---' };
            if isempty(res.warnings)
                lines{end+1} = '  None';
            else
                lines = [lines, res.warnings];
            end
            txtResult.Value = lines;
            ddGrade.Value = res.grade;
            btnSave.Enable = 'on';
        catch ME
            close(d);
            uialert(fig, ME.message, 'Pipeline Error');
        end
    end

    function onSave(~, ~)
        revTime = toc(state.reviewTic);
        comment = strjoin(txtNotes.Value, ' ');
        logPath = save_report(state.res, ddGrade.Value, comment, revTime, cfg);
        lblSaveMsg.Text = sprintf('Saved in %.1fs -> %s', revTime, logPath);
    end
end