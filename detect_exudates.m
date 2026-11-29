function exResult = detect_exudates(preprocessedImg, odResult, vesselMask)
    % Filename: detect_exudates.m
    
    if size(preprocessedImg, 3) >= 3
        greenChannel = preprocessedImg(:,:,2); 
    else
        greenChannel = preprocessedImg;
    end
    
    % Smooth out CLAHE noise
    smoothedGreen = medfilt2(greenChannel, [7 7]); 
    
    % Strict Retina Mask
    retinaMask = smoothedGreen > 15;
    retinaMask = imerode(retinaMask, strel('disk', 20));
    
    % Top-Hat Filtering
    se = strel('disk', 15);
    brightBlobs = imtophat(smoothedGreen, se);
    
    % Mask out background
    brightBlobs(~retinaMask) = 0;
    
    % DYNAMIC THRESHOLDING
    meanVal = mean(brightBlobs(retinaMask));
    stdVal = std(double(brightBlobs(retinaMask)));
    exMask = brightBlobs > (meanVal + 3.5 * stdVal);
    
    % Mask out Optic Disc
    [imgHeight, imgWidth] = size(smoothedGreen);
    [X, Y] = meshgrid(1:imgWidth, 1:imgHeight);
    odDist = sqrt((X - odResult.center(1)).^2 + (Y - odResult.center(2)).^2);
    odBlindSpot = odDist < (odResult.radius * 2.0); 
    exMask(odBlindSpot) = false;
    
    % CRITICAL FIX: Mask out thick vessels (CLAHE Halos)
    thickVessels = imdilate(vesselMask, strel('disk', 8));
    exMask = exMask & ~thickVessels;
    
    % Noise Cleanup
    exMask = bwareaopen(exMask, 20); 
    
    % Extract Coordinates
    props = regionprops(exMask, 'Centroid', 'BoundingBox');
    exResult.mask = exMask;
    exResult.count = length(props);
    if exResult.count > 0
        exResult.centroids = cat(1, props.Centroid);
        exResult.boundingBoxes = cat(1, props.BoundingBox);
    else
        exResult.centroids = [];
        exResult.boundingBoxes = [];
    end
end