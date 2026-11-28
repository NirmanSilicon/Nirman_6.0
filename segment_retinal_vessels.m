function vesselMask = segment_retinal_vessels(preprocessedImg)
    % Filename: segment_retinal_vessels.m
    % Purpose: Extracts the retinal vascular network from a HIGH-RES preprocessed image.
    
    % 1. Extract the Green Channel
    if size(preprocessedImg, 3) >= 3
        greenChannel = preprocessedImg(:,:,2); 
    else
        greenChannel = preprocessedImg;
    end
    
    % 2. Morphological Bottom-Hat Filtering
    % The input is already enhanced, so we jump straight to extracting the dark tubular vessels
    se = strel('disk', 8);
    vesselEnhanced = imbothat(greenChannel, se);
    
    % 3. Adaptive Thresholding
    bw = imbinarize(vesselEnhanced, 'adaptive', 'Sensitivity', 0.55);
    
    % 4. Noise Cleanup (Remove tiny isolated pixels)
    bw = bwareaopen(bw, 40); 
    
    % 5. Apply FOV Mask (Eroded to avoid camera edges)
    retinaMask = greenChannel > 15;
    retinaMask = imerode(retinaMask, strel('disk', 10));
    
    vesselMask = bw & retinaMask;
end