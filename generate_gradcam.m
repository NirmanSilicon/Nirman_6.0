function gradResult = generate_gradcam(net, classNames, img224)
% Filename: generate_gradcam.m
% Location: SIH26038_DR_Screening\explainability\generate_gradcam.m
% Purpose: Generates an explainability heatmap for the predicted DR grade.

% 1. Run standard inference to get the prediction
[YPred, scores] = classify(net, img224);
predClassIdx = find(classNames == string(YPred));

% 2. Generate the Grad-CAM Heatmap
% We target the last addition layer in ResNet-50 before the global average pooling.
% In MATLAB's default resnet50, this is usually 'add_16' or 'activation_49_relu'.
% The 'gradCAM' function automatically finds the appropriate reduction layer if not specified.
scoreMap = gradCAM(net, img224, YPred);

% 3. Normalize the heatmap to [0, 1] for visualization
scoreMap = scoreMap - min(scoreMap(:));
if max(scoreMap(:)) ~= 0
    scoreMap = scoreMap / max(scoreMap(:));
end

% 4. Create the Colored Overlay (Jet Colormap)
% Convert the grayscale heatmap into a colored RGB image
cmap = jet(255);
heatmapRGB = ind2rgb(uint8(scoreMap * 255), cmap);

% Overlay the heatmap onto the original image (0.5 transparency)
overlay = 0.5 * im2double(img224) + 0.5 * heatmapRGB;

% 5. Package the Results
gradResult.predictedClass = string(YPred);
gradResult.confidence = scores(predClassIdx);
gradResult.heatmap = scoreMap;
gradResult.overlay = overlay;
end