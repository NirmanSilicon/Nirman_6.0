function maResult = detect_microaneurysms(preprocessedImg, vesselMask)
    % Filename: detect_microaneurysms.m
    
    if size(preprocessedImg, 3) >= 3
        greenChannel = preprocessedImg(:,:,2); 
    else
        greenChannel = preprocessedImg;
    end
    
    % 1. Wipe out the harsh CLAHE texture noise using a median filter
    % This preserves the sharp edges of true microaneurysms but destroys salt-and-pepper noise.
    smoothedGreen = medfilt2(greenChannel, [5 5]);
    
    % 2. Strict Retina Mask
    retinaMask = smoothedGreen > 15;
    retinaMask = imerode(retinaMask, strel('disk', 20)); 
    
    % 3. Bottom-Hat Filtering
    se = strel('disk', 4);
    darkBlobs = imbothat(smoothedGreen, se);
    
    % 4. Mask out background BEFORE thresholding
    darkBlobs(~retinaMask) = 0;
    
    % 5. DYNAMIC THRESHOLDING
    % Only keep pixels that are significantly darker than the retina's statistical average
    meanVal = mean(darkBlobs(retinaMask));
    stdVal = std(double(darkBlobs(retinaMask)));
    maMask = darkBlobs > (meanVal + 3.5 * stdVal); 
    
   % 6. Subtract Vessels (wider guard to remove vessel-edge halos)
    thickVessels = imdilate(vesselMask, strel('disk', 5));
    maMask = maMask & ~thickVessels;
    
    % 7. Size & Shape Filtering (remove tiny noise and elongated vessel fragments)
    maMask = bwareafilt(maMask, [5, 45]);
    props = regionprops(maMask, 'Centroid', 'Area', 'Eccentricity', 'PixelIdxList');
    if ~isempty(props)
        keep = [props.Eccentricity] < 0.85; % MAs are roughly circular, vessels are elongated
        props = props(keep);
        cleanMask = false(size(maMask));
        for k = 1:numel(props)
            cleanMask(props(k).PixelIdxList) = true;
        end
        maMask = cleanMask;
    end
    
    % 8. Extract Coordinates
    maResult.mask = maMask;
    maResult.count = length(props);
    if maResult.count > 0
        maResult.centroids = cat(1, props.Centroid);
    else
        maResult.centroids = [];
    end