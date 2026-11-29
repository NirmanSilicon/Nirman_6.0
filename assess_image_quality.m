function quality = assess_image_quality(img, config)
    % Filename: assess_image_quality.m
    % Purpose: Evaluates FOV, blur, illumination, contrast, and disc/macula framing.

    if nargin < 2
        config.blurThreshold      = 10.0;  % Re-tightened from 3.5
        config.lowLightThreshold  = 30.0;  % Re-tightened from 15.0
        config.highLightThreshold = 235.0;
        config.contrastThreshold  = 15.0;  % Re-tightened from 8.0
        config.fovMinThreshold    = 0.20;  % Re-tightened from 0.05 (20% min retina area)
    end

    if size(img, 3) >= 3
        grayImg      = rgb2gray(img(:,:,1:3));
        greenChannel = img(:,:,2);
    else
        grayImg      = img;
        greenChannel = img;
    end

    retinaMask = grayImg > 15;
    quality.fovScore = sum(retinaMask(:)) / numel(retinaMask);
    validPixels = grayImg(retinaMask);

    lapFilter  = fspecial('laplacian', 0);
    edges      = imfilter(double(greenChannel), lapFilter, 'replicate');
    validEdges = edges(retinaMask);

    if isempty(validEdges)
        quality.blurScore = 0;
    else
        quality.blurScore = var(validEdges(:));
    end

    if isempty(validPixels)
        quality.illuminationScore = 0;
        quality.contrastScore     = 0;
    else
        quality.illuminationScore = mean(validPixels);
        quality.contrastScore     = std(double(validPixels));
    end

    % --- Disc & Macula Framing Check ---
    quality.framingOK = true;
    if quality.fovScore >= config.fovMinThreshold && ...
       exist('localize_optic_disc', 'file') == 2 && exist('localize_fovea', 'file') == 2
        try
            innerMask = imerode(retinaMask, strel('disk', 15));
            od  = localize_optic_disc(img);
            fov = localize_fovea(img, od);

            odIn  = is_point_inside(od.center, innerMask);
            fovIn = is_point_inside(fov.center, innerMask);
            if ~(odIn && fovIn) || od.confidence < 0.2
                quality.framingOK = false;
            end
        catch
            quality.framingOK = true; % Do not crash gatekeeper if localization fails
        end
    end

    isBadFov      = quality.fovScore < config.fovMinThreshold;
    isBlurry      = quality.blurScore < config.blurThreshold;
    isDark        = quality.illuminationScore < config.lowLightThreshold;
    isWashedOut   = quality.illuminationScore > config.highLightThreshold;
    isLowContrast = quality.contrastScore < config.contrastThreshold;

    feedback = {};
    if isBadFov
        feedback{end+1} = 'Insufficient field of view. Recapture centered retina.';
        quality.isGradable = false;
        quality.overallScore = "UNGRADABLE";
    elseif isBlurry
        feedback{end+1} = 'Image too blurry. Hold steady and refocus.';
        quality.isGradable = false;
        quality.overallScore = "UNGRADABLE";
    elseif isDark || isWashedOut || isLowContrast || ~quality.framingOK
        if isDark,              feedback{end+1} = 'Poor illumination.'; end
        if isWashedOut,         feedback{end+1} = 'Overexposed.'; end
        if isLowContrast,       feedback{end+1} = 'Low contrast.'; end
        if ~quality.framingOK,  feedback{end+1} = 'Optic disc or macula poorly framed.'; end
        quality.isGradable = true;
        quality.overallScore = "BORDERLINE";
    else
        feedback{end+1} = 'Image meets quality and framing standards.';
        quality.isGradable = true;
        quality.overallScore = "GOOD";
    end

    quality.feedback = strjoin(feedback, ' | ');
end

function inside = is_point_inside(pt, mask)
    x = round(pt(1)); y = round(pt(2));
    [H, W] = size(mask);
    if x >= 1 && x <= W && y >= 1 && y <= H
        inside = mask(y, x);
    else
        inside = false;
    end
end