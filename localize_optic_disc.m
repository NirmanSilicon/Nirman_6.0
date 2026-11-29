function result = localize_optic_disc(img)
    % Filename: localize_optic_disc.m
    % Location: SIH26038_DR_Screening\segmentation\localize_optic_disc.m
    
    if size(img, 3) >= 3
        % The Red channel often contains the most uniform brightness for the OD
        channel = img(:,:,1); 
    else
        channel = img;
    end
    
    % 1. Heavy filtering to remove blood vessels and lesions
    blurred = medfilt2(channel, [25 25]);
    
    % 2. Thresholding the brightest regions
    maxVal = double(max(blurred(:)));
    threshold = maxVal * 0.90; % Top 10% brightness
    bw = blurred > threshold;
    
    % 3. Morphological cleanup to isolate the main disc
    bw = imopen(bw, strel('disk', 15));
    props = regionprops(bw, 'Area', 'Centroid', 'EquivDiameter');
    
    % 4. Fallback if nothing is found
    if isempty(props)
        result.center = [size(img,2)/2, size(img,1)/2];
        result.radius = 40;
        result.confidence = 0.1;
        return;
    end
    
    % 5. Select the largest bright blob as the Optic Disc
    [~, idx] = max([props.Area]);
    result.center = props(idx).Centroid;
    result.radius = max(props(idx).EquivDiameter / 2, 20); % Ensure a minimum radius
    
    % Confidence scales with the size of the detected region
    result.confidence = min(1.0, props(idx).Area / 5000); 
end