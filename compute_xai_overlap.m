function xaiMetrics = compute_xai_overlap(scoreMapResized, maResult, exResult, hemResult)
% Filename: compute_xai_overlap.m
% Purpose: Quantifies spatial agreement between Grad-CAM heatmap and CV lesion masks.

% 1. Combine all detected lesion masks
lesionMask = false(size(scoreMapResized));
if isfield(maResult, 'mask')  && ~isempty(maResult.mask),  lesionMask = lesionMask | maResult.mask;  end
if isfield(exResult, 'mask')  && ~isempty(exResult.mask),  lesionMask = lesionMask | exResult.mask;  end
if isfield(hemResult, 'mask') && ~isempty(hemResult.mask), lesionMask = lesionMask | hemResult.mask; end

% 2. Binarize Grad-CAM at top 50% attention
camMask = scoreMapResized >= 0.50;

if ~any(lesionMask(:))
    xaiMetrics.iou = 0;
    xaiMetrics.dice = 0;
    xaiMetrics.lesionCoverage = 0;
    xaiMetrics.note = "No CV lesions present to measure overlap.";
    return;
end

% Slightly dilate tiny point lesions so coarse Grad-CAM alignment is measurable
lesionZone = imdilate(lesionMask, strel('disk', 8));

intersection = nnz(camMask & lesionZone);
unionCount   = nnz(camMask | lesionZone);

xaiMetrics.iou  = intersection / max(unionCount, 1);
xaiMetrics.dice = (2 * intersection) / max(nnz(camMask) + nnz(lesionZone), 1);
xaiMetrics.lesionCoverage = nnz(camMask & lesionMask) / max(nnz(lesionMask), 1);
xaiMetrics.note = sprintf('IoU: %.3f | Dice: %.3f | Lesion-in-CAM: %.1f%%', ...
    xaiMetrics.iou, xaiMetrics.dice, xaiMetrics.lesionCoverage * 100);
end