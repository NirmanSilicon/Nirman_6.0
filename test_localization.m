%% STAGE 3: LOCALIZATION VISUALIZATION SCRIPT
% Filename: test_localization.m
% Location: SIH26038_DR_Screening\segmentation\test_localization.m
clc; clear; close all;

rootDir = 'C:\Users\subhr\MATLAB Drive\SIH26038_DR_Screening';
rawDir = fullfile(rootDir, 'data', 'APTOS_Raw'); 

imds = imageDatastore(rawDir, 'IncludeSubfolders', true);
imds = shuffle(imds); % Pick a random image

img = imread(imds.Files{1});
[~, name, ext] = fileparts(imds.Files{1});

% Run localization
odResult = localize_optic_disc(img);
fovResult = localize_fovea(img, odResult);

% Visualize
figure('Name', ['Anatomical Localization: ' name ext], 'Position', [200, 200, 800, 600]);
imshow(img);
hold on;

% Draw Optic Disc (Yellow)
viscircles(odResult.center, odResult.radius, 'Color', 'y', 'LineWidth', 2);
plot(odResult.center(1), odResult.center(2), 'y+', 'MarkerSize', 15, 'LineWidth', 2);
text(odResult.center(1), odResult.center(2) - odResult.radius - 20, ...
    sprintf('Optic Disc (Conf: %.2f)', odResult.confidence), ...
    'Color', 'y', 'FontSize', 12, 'FontWeight', 'bold', 'HorizontalAlignment', 'center');

% Draw Fovea (Cyan)
viscircles(fovResult.center, fovResult.radius, 'Color', 'c', 'LineWidth', 2, 'LineStyle', '--');
plot(fovResult.center(1), fovResult.center(2), 'c+', 'MarkerSize', 15, 'LineWidth', 2);
text(fovResult.center(1), fovResult.center(2) - fovResult.radius - 20, ...
    'Fovea / Macula', 'Color', 'c', 'FontSize', 12, 'FontWeight', 'bold', 'HorizontalAlignment', 'center');

hold off;
fprintf('Localization complete for %s.\n', [name ext]);