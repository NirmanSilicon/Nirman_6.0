%% SIH26038 BATCH PREPROCESSING SCRIPT
clc; clear; close all;

% 1. Define your source and destination directories
rawDir = 'C:\Users\subhr\MATLAB Drive\NAVANSH1\data\APTOS'; 
prepDir = 'C:\Users\subhr\MATLAB Drive\NAVANSH1\data\APTOS_Preprocessed';

% 2. Create the target directory structure
fprintf('Setting up destination folders in %s...\n', prepDir);
for classIdx = 0:4
    targetFolder = fullfile(prepDir, num2str(classIdx));
    if ~exist(targetFolder, 'dir')
        mkdir(targetFolder);
    end
end

% 3. Loop through each severity grade folder (0 to 4)
for classIdx = 0:4
    sourceFolder = fullfile(rawDir, num2str(classIdx));
    targetFolder = fullfile(prepDir, num2str(classIdx));
    
    % Get all files in this class folder
    imageFiles = dir(fullfile(sourceFolder, '*.*'));
    % Filter out hidden/system directories like '.' and '..'
    imageFiles = imageFiles(~ismember({imageFiles.name}, {'.', '..'}));
    
    fprintf('Processing Grade %d: %d images found...\n', classIdx, length(imageFiles));
    
    for i = 1:length(imageFiles)
        imgName = imageFiles(i).name;
        sourcePath = fullfile(sourceFolder, imgName);
        
        try
            % Read raw image
            rawImg = imread(sourcePath);
            
            % A. Auto-Crop the black borders
            grayMask = rgb2gray(rawImg) > 15; 
            props = regionprops(grayMask, 'BoundingBox', 'Area');
            if ~isempty(props)
                [~, maxIdx] = max([props.Area]);
                croppedImg = imcrop(rawImg, props(maxIdx).BoundingBox);
            else
                croppedImg = rawImg; % Fallback if mask fails
            end
            
            % B. Resize to ResNet-50 expected input
            resizedImg = imresize(croppedImg, [224, 224]);
            
            % C. Extract Green Channel and Apply CLAHE
            if size(resizedImg, 3) >= 3
                greenChannel = resizedImg(:, :, 2);
            else
                greenChannel = resizedImg;
            end
            claheImg = adapthisteq(greenChannel, 'NumTiles', [8 8], 'ClipLimit', 0.02);
            
            % D. Convert back to 3-channel for neural network compatibility
            finalReadyImg = repmat(claheImg, [1 1 3]);
            
            % 4. Save the processed image
            [~, baseName, ~] = fileparts(imgName);
            imwrite(finalReadyImg, fullfile(targetFolder, [baseName '.png']));
            
        catch ME
            fprintf('  -> ERROR processing %s: %s\n', imgName, ME.message);
        end
        
        % Print progress every 100 images
        if mod(i, 100) == 0
            fprintf('  -> Processed %d/%d images in Grade %d\n', i, length(imageFiles), classIdx);
        end
    end
end
fprintf('\n--- BATCH PREPROCESSING COMPLETE ---\n');
fprintf('Your dataset is fully prepared for ResNet-50 training.\n');