function annotatedImg = generate_annotated_retina(img, odResult, fovResult, maResult, exResult, hemResult)
% Filename: generate_annotated_retina.m
% Purpose: Burns lesion and anatomical bounding boxes into an RGB image matrix.

fig = figure('Visible', 'off');
imshow(img);
hold on;

viscircles(odResult.center, odResult.radius, 'Color', 'y', 'LineWidth', 1);
viscircles(fovResult.center, fovResult.radius, 'Color', 'c', 'LineWidth', 1, 'LineStyle', '--');

if maResult.count > 0, plot(maResult.centroids(:,1), maResult.centroids(:,2), 'r*', 'MarkerSize', 4); end
if exResult.count > 0
    for i = 1:exResult.count, rectangle('Position', exResult.boundingBoxes(i,:), 'EdgeColor', 'g'); end
end
if hemResult.count > 0
    for i = 1:hemResult.count, rectangle('Position', hemResult.boundingBoxes(i,:), 'EdgeColor', 'm', 'LineStyle', '--'); end
end

hold off;

% Capture figure as RGB array
frame = getframe(gca);
annotatedImg = frame.cdata;
close(fig);
end