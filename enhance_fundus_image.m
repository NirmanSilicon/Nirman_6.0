function enhancedImg = enhance_fundus_image(img)
% Filename: enhance_fundus_image.m
% Location: SIH26038_DR_Screening\quality_assessment\enhance_fundus_image.m
% Purpose: Normalizes illumination, denoises, and enhances contrast for BORDERLINE images.

% 1. Extract Green Channel (best absorption by hemoglobin/retinal structures)
if size(img, 3) >= 3
    grayImg = img(:, :, 2);
else
    grayImg = img;
end

% 2. Denoising
% Use a 3x3 median filter to remove salt-and-pepper sensor noise 
% without blurring the critical edges of microaneurysms or vessels.
denoisedImg = medfilt2(grayImg, [3 3]);

% 3. Illumination Normalization
% Estimate the background illumination profile using morphological opening
% A large disk element (size 30) captures the broad lighting gradient, ignoring fine vessels.
background = imopen(denoisedImg, strel('disk', 30));

% Subtract the uneven background to flatten the lighting
normalizedImg = imsubtract(denoisedImg, background);

% Add back the mean intensity to prevent the image from becoming completely black
meanIntensity = mean2(background(background > 15));
if isnan(meanIntensity)
    meanIntensity = 50; % Fallback
end
normalizedImg = imadd(normalizedImg, uint8(meanIntensity));

% 4. Contrast Enhancement (CLAHE)
% Use a conservative ClipLimit (0.015) to avoid amplifying remaining noise into fake lesions.
claheImg = adapthisteq(normalizedImg, 'NumTiles', [8 8], 'ClipLimit', 0.015);

% 5. Convert back to 3-channel format for downstream pipeline compatibility
enhancedImg = repmat(claheImg, [1 1 3]);
end