function hemResult = detect_hemorrhages(preprocessedImg, vesselMask)
% Filename: detect_hemorrhages.m
% Purpose: Detects larger dark lesions (hemorrhages) using statistical thresholding.

if size(preprocessedImg, 3) >= 3
    greenChannel = preprocessedImg(:,:,2); 
else
    greenChannel = preprocessedImg;
end

% 1. Smooth texture and create strict mask
smoothedGreen = medfilt2(greenChannel, [7 7]);
retinaMask = imerode(smoothedGreen > 15, strel('disk', 20));

% 2. Bottom-Hat Filtering for larger dark regions (radius 12)
se = strel('disk', 12);
darkBlobs = imbothat(smoothedGreen, se);
darkBlobs(~retinaMask) = 0;

% 3. Dynamic Thresholding
meanVal = mean(darkBlobs(retinaMask));
stdVal = std(double(darkBlobs(retinaMask)));
hemMask = darkBlobs > (meanVal + 3.0 * stdVal); 

% 4. Strict Vessel Subtraction
thickVessels = imdilate(vesselMask, strel('disk', 10));
hemMask = hemMask & ~thickVessels;

% 5. Size Filtering (40 to 800 pixels - much larger than MAs)
hemMask = bwareafilt(hemMask, [40, 800]);

% 6. Package Results
props = regionprops(hemMask, 'Centroid', 'BoundingBox');
hemResult.mask = hemMask;
hemResult.count = length(props);
if hemResult.count > 0
    hemResult.centroids = cat(1, props.Centroid);
    hemResult.boundingBoxes = cat(1, props.BoundingBox);
else
    hemResult.centroids = [];
    hemResult.boundingBoxes = [];
end
end