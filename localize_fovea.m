function result = localize_fovea(img, odResult)
    % Filename: localize_fovea.m
    % Location: SIH26038_DR_Screening\segmentation\localize_fovea.m
    % Purpose: Locates fovea using distance, horizontal alignment, and strict left/right eye directionality.
    
    if size(img, 3) >= 3
        greenChannel = img(:,:,2); 
    else
        greenChannel = img;
    end
    
    [imgHeight, imgWidth] = size(greenChannel);
    
    % 1. Smooth to remove vessels
    blurred = imfilter(double(greenChannel), fspecial('gaussian', 60, 20), 'replicate');
    
    % 2. Create spatial coordinate grid
    [X, Y] = meshgrid(1:imgWidth, 1:imgHeight);
    
    % 3. CONSTRAINT 1: Distance from Optic Disc (2 to 5.5 radii away)
    odDist = sqrt((X - odResult.center(1)).^2 + (Y - odResult.center(2)).^2);
    validDist = (odDist > odResult.radius * 2) & (odDist < odResult.radius * 5.5);
    
    % 4. CONSTRAINT 2: Horizontal Alignment (+/- 2 OD radii vertically)
    validVert = abs(Y - odResult.center(2)) < (odResult.radius * 2);
    
    % 5. CONSTRAINT 3: Directionality (Left vs Right Eye)
    % If OD is on the right, search ONLY left. If OD is on the left, search ONLY right.
    if odResult.center(1) > (imgWidth / 2)
        validDir = X < odResult.center(1); % Search Left
    else
        validDir = X > odResult.center(1); % Search Right
    end
    
    % 6. CONSTRAINT 4: Strict Border Avoidance
    % Erode the mask by 30 pixels so the search area never touches the black edge
    retinaMask = greenChannel > 15;
    retinaMask = imerode(retinaMask, strel('disk', 30)); 
    
    % 7. Combine all constraints to create a foolproof search box
    searchArea = validDist & validVert & validDir & retinaMask;
    
    % Mask out everything outside this strict anatomical zone
    blurred(~searchArea) = max(blurred(:)); 
    
    % 8. Find the darkest pixel only inside the valid search area
    [~, minIdx] = min(blurred(:));
    [y, x] = ind2sub([imgHeight, imgWidth], minIdx);
    
    % Fallback if it fails to find a valid pixel
    if x == 1 && y == 1 || ~searchArea(y, x)
        if odResult.center(1) > (imgWidth / 2)
            result.center = [odResult.center(1) - (odResult.radius * 2.5), odResult.center(2)]; % Guess left
        else
            result.center = [odResult.center(1) + (odResult.radius * 2.5), odResult.center(2)]; % Guess right
        end
        result.confidence = 0.1;
    else
        result.center = [x, y];
        result.confidence = 0.8;
    end
    
    result.radius = odResult.radius;
end