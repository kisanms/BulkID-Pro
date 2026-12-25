import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  Stage,
  Layer,
  Rect,
  Text,
  Image as KonvaImage,
  Group,
  Transformer,
  Line,
} from 'react-konva';
import { ChevronLeft, ChevronRight, CreditCard, Upload } from 'lucide-react';
import { computeContainRect, removeWhiteBackground } from '../utils/signatureUtils';

// Offscreen canvas for accurate Auto-Shrink Text measurement
const measureCanvas = document.createElement('canvas');
const measureCtx = measureCanvas.getContext('2d');

function computeFittedFontSize(text, fontFamily, maxFontSize, maxWidth, bold, italic, autoShrink) {
  if (!autoShrink || !text || maxWidth <= 10) return maxFontSize;
  const stylePrefix = `${italic ? 'italic ' : ''}${bold ? 'bold ' : ''}`;
  let size = maxFontSize;
  while (size > 6) {
    measureCtx.font = `${stylePrefix}${size}px "${fontFamily}"`;
    const metrics = measureCtx.measureText(text);
    if (metrics.width <= maxWidth - 4) {
      return size;
    }
    size -= 1;
  }
  return 6;
}

function useHtmlImage(src) {
  const [img, setImg] = useState(null);
  useEffect(() => {
    if (!src) {
      setImg(null);
      return;
    }
    const image = new window.Image();
    image.onload = () => setImg(image);
    image.onerror = () => setImg(null);
    image.src = src;
  }, [src]);
  return img;
}

function CroppedPhotoImage({ filePath, width, height, cropMode, fallbackImg }) {
  const [dataUrl, setDataUrl] = useState(null);

  useEffect(() => {
    let active = true;
    if (!filePath || !window.bulkid?.readCroppedPhotoDataUrl) {
      setDataUrl(null);
      return;
    }
    const targetW = Math.max(120, Math.round(width * 2));
    const targetH = Math.max(120, Math.round(height * 2));
    window.bulkid
      .readCroppedPhotoDataUrl({
        filePath,
        width: targetW,
        height: targetH,
        mode: cropMode || 'smart',
      })
      .then((res) => {
        if (active) setDataUrl(res);
      });
    return () => {
      active = false;
    };
  }, [filePath, width, height, cropMode]);

  const croppedImg = useHtmlImage(dataUrl);
  const imgToDraw = croppedImg || fallbackImg;

  if (!imgToDraw) {
    return (
      <Text
        text="PHOTO"
        width={width}
        height={height}
        align="center"
        verticalAlign="middle"
        fontSize={13}
        fontStyle="bold"
        fill="#475569"
      />
    );
  }

  return <KonvaImage image={imgToDraw} width={width} height={height} />;
}

function QrBarcodeImage({ codeType, value, width, height }) {
  const [dataUrl, setDataUrl] = useState(null);

  useEffect(() => {
    let active = true;
    if (!window.bulkid?.generateCodeDataUrl) {
      setDataUrl(null);
      return;
    }
    window.bulkid
      .generateCodeDataUrl({
        codeType: codeType || 'qr',
        text: value || '101',
        width: Math.max(200, Math.round(width * 2)),
        bcid: 'code128',
      })
      .then((res) => {
        if (active) setDataUrl(res);
      });
    return () => {
      active = false;
    };
  }, [codeType, value, width]);

  const img = useHtmlImage(dataUrl);

  if (!img) {
    return (
      <Text
        text={`${codeType === 'barcode' ? 'BARCODE' : 'QR'}\n[${value}]`}
        width={width}
        height={height}
        align="center"
        verticalAlign="middle"
        fontSize={10}
        fontStyle="bold"
        fill="#0e7490"
      />
    );
  }

  return <KonvaImage image={img} width={width} height={height} />;
}

function SignatureGraphic({ imageDataUrl, width, height, removeWhiteBg, opacity, placeholderText }) {
  const [resolvedUrl, setResolvedUrl] = useState(imageDataUrl || null);

  useEffect(() => {
    let active = true;
    if (!imageDataUrl) {
      setResolvedUrl(null);
      return;
    }
    if (!removeWhiteBg) {
      setResolvedUrl(imageDataUrl);
      return;
    }
    removeWhiteBackground(imageDataUrl).then((out) => {
      if (active) setResolvedUrl(out || imageDataUrl);
    });
    return () => {
      active = false;
    };
  }, [imageDataUrl, removeWhiteBg]);

  const img = useHtmlImage(resolvedUrl);

  if (!img) {
    return (
      <Text
        text={placeholderText || 'SIGNATURE'}
        width={width}
        height={height}
        align="center"
        verticalAlign="middle"
        fontSize={10}
        fontStyle="bold"
        fill="#6d28d9"
      />
    );
  }

  const rect = computeContainRect(
    img.naturalWidth || img.width,
    img.naturalHeight || img.height,
    0,
    0,
    width,
    height
  );

  return (
    <KonvaImage
      image={img}
      x={rect.x}
      y={rect.y}
      width={rect.width}
      height={rect.height}
      opacity={opacity ?? 1}
    />
  );
}

export default function CardCanvas({
  activeSide,
  onChangeSide,
  frontDesign,
  backDesign,
  elements,
  selectedId,
  onSelect,
  onUpdateElement,
  onDeleteElement,
  onDropColumn,
  cardWidthMm,
  cardHeightMm,
  currentRow,
  currentRowIndex,
  totalRows,
  onPrevStudent,
  onNextStudent,
  currentPhotoDataUrl,
  currentPhotoPath,
  onOpenDesignModal,
  onStageDimsChange,
  t,
}) {
  const containerRef = useRef(null);
  const trRef = useRef(null);
  const shapeRefs = useRef({});
  const stageRef = useRef(null);

  const [containerSize, setContainerSize] = useState({ width: 700, height: 500 });
  const [snapGuides, setSnapGuides] = useState({ vertical: false, horizontal: false });

  const activeDesign = activeSide === 'front' ? frontDesign : backDesign;
  const bgImage = useHtmlImage(activeDesign?.dataUrl);
  const studentPhotoImg = useHtmlImage(currentPhotoDataUrl);

  // Observe container size to scale card canvas cleanly
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Compute exact Stage pixel dimensions preserving card aspect ratio
  const stageDims = useMemo(() => {
    const padX = 64;
    const padY = 64;
    const availW = Math.max(240, containerSize.width - padX);
    const availH = Math.max(200, containerSize.height - padY);
    const ratio = (Number(cardWidthMm) || 86) / (Number(cardHeightMm) || 54);

    let width = availW;
    let height = width / ratio;
    if (height > availH) {
      height = availH;
      width = height * ratio;
    }
    return {
      width: Math.round(width),
      height: Math.round(height),
    };
  }, [containerSize, cardWidthMm, cardHeightMm]);

  useEffect(() => {
    if (onStageDimsChange) {
      onStageDimsChange(stageDims);
    }
  }, [stageDims, onStageDimsChange]);

  // Attach Konva Transformer to selected node
  useEffect(() => {
    const tr = trRef.current;
    if (!tr) return;
    const selectedNode = selectedId ? shapeRefs.current[selectedId] : null;
    if (selectedNode) {
      tr.nodes([selectedNode]);
      tr.getLayer().batchDraw();
    } else {
      tr.nodes([]);
      tr.getLayer().batchDraw();
    }
  }, [selectedId, elements, activeSide]);

  // Keyboard Delete / Backspace to delete selected element
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!selectedId) return;
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        onDeleteElement(selectedId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, onDeleteElement]);

  const handleDragMove = (e) => {
    const node = e.target;
    const centerX = stageDims.width / 2;
    const centerY = stageDims.height / 2;
    const nodeCenterX = node.x() + node.width() / 2;
    const nodeCenterY = node.y() + node.height() / 2;
    const snapThreshold = 6;

    let snapV = false;
    let snapH = false;

    if (Math.abs(nodeCenterX - centerX) < snapThreshold) {
      node.x(centerX - node.width() / 2);
      snapV = true;
    }
    if (Math.abs(nodeCenterY - centerY) < snapThreshold) {
      node.y(centerY - node.height() / 2);
      snapH = true;
    }
    setSnapGuides({ vertical: snapV, horizontal: snapH });
  };

  const handleDragEnd = (el, e) => {
    setSnapGuides({ vertical: false, horizontal: false });
    onUpdateElement(el.id, {
      x: Math.round(e.target.x()),
      y: Math.round(e.target.y()),
    });
  };

  const handleTransformEnd = (el, e) => {
    const node = e.target;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();
    node.scaleX(1);
    node.scaleY(1);

    const newWidth = Math.max(24, Math.round(node.width() * scaleX));
    const newHeight = Math.max(18, Math.round(node.height() * scaleY));

    onUpdateElement(el.id, {
      x: Math.round(node.x()),
      y: Math.round(node.y()),
      width: newWidth,
      height: newHeight,
    });
  };

  const handleDropOnCanvas = (e) => {
    e.preventDefault();
    const colName = e.dataTransfer.getData('application/bulkid-column');
    if (!colName || !stageRef.current) return;

    const stageBox = stageRef.current.container().getBoundingClientRect();
    const dropX = Math.max(8, Math.min(stageDims.width - 120, e.clientX - stageBox.left));
    const dropY = Math.max(8, Math.min(stageDims.height - 28, e.clientY - stageBox.top));
    onDropColumn(colName, Math.round(dropX), Math.round(dropY));
  };

  const resolveText = (el) => {
    if (el.isStatic) return el.text || 'Static Text';
    if (currentRow && el.column && currentRow[el.column] !== undefined) {
      return currentRow[el.column] || `{${el.column}}`;
    }
    return `{${el.column || 'Field'}}`;
  };

  return (
    <main className="flex-1 bg-slate-200 flex flex-col min-w-0 overflow-hidden">
      {/* Canvas Toolbar: Front/Back Toggle + Student Live Preview Controls */}
      <div className="px-4 py-2 bg-slate-100 border-b border-slate-300 flex items-center justify-between gap-3 shrink-0">
        {/* Front / Back Switcher */}
        <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-300 shadow-sm">
          <button
            onClick={() => onChangeSide('front')}
            className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
              activeSide === 'front'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t.frontSide}
          </button>
          <button
            onClick={() => onChangeSide('back')}
            className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
              activeSide === 'back'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t.backSide}
          </button>
        </div>

        {/* Card Size Info */}
        <div className="text-xs font-semibold text-slate-600 hidden md:flex items-center gap-1.5">
          <CreditCard className="w-4 h-4 text-slate-500" />
          <span>
            {t.cardSize}: {cardWidthMm} × {cardHeightMm} mm
          </span>
        </div>

        {/* Live Student Preview Navigator */}
        <div className="flex items-center gap-2">
          <button
            onClick={onPrevStudent}
            disabled={totalRows === 0}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-bold text-slate-800 border border-slate-300 shadow-sm"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            {t.prev}
          </button>
          <div className="text-xs font-semibold text-slate-700 min-w-[96px] text-center bg-white px-2.5 py-1.5 rounded-lg border border-slate-300">
            {totalRows > 0 ? (
              <span>
                <strong className="text-slate-900">{currentRowIndex + 1}</strong> / {totalRows}
              </span>
            ) : (
              <span className="text-slate-400">0 Rows</span>
            )}
          </div>
          <button
            onClick={onNextStudent}
            disabled={totalRows === 0}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-bold text-slate-800 border border-slate-300 shadow-sm"
          >
            {t.next}
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Center Interactive Konva Stage */}
      <div
        ref={containerRef}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDropOnCanvas}
        className="flex-1 flex items-center justify-center relative overflow-hidden p-4 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:18px_18px]"
      >
        <div className="relative shadow-xl shadow-slate-400/50 rounded-md overflow-hidden ring-1 ring-slate-400">
          <Stage
            ref={stageRef}
            width={stageDims.width}
            height={stageDims.height}
            onMouseDown={(e) => {
              if (e.target === e.target.getStage() || e.target.name() === 'card-bg') {
                onSelect(null);
              }
            }}
          >
            <Layer>
              {/* Blank Card White Base */}
              <Rect
                name="card-bg"
                x={0}
                y={0}
                width={stageDims.width}
                height={stageDims.height}
                fill="#ffffff"
              />

              {/* Uploaded Card Background Image */}
              {bgImage && (
                <KonvaImage
                  name="card-bg"
                  image={bgImage}
                  x={0}
                  y={0}
                  width={stageDims.width}
                  height={stageDims.height}
                />
              )}

              {/* Snap-to-Center Guidelines */}
              {snapGuides.vertical && (
                <Line
                  points={[stageDims.width / 2, 0, stageDims.width / 2, stageDims.height]}
                  stroke="#3b82f6"
                  strokeWidth={1}
                  dash={[4, 4]}
                />
              )}
              {snapGuides.horizontal && (
                <Line
                  points={[0, stageDims.height / 2, stageDims.width, stageDims.height / 2]}
                  stroke="#3b82f6"
                  strokeWidth={1}
                  dash={[4, 4]}
                />
              )}

              {/* Render Elements */}
              {elements.map((el) => {
                const isSelected = el.id === selectedId;

                if (el.type === 'text') {
                  const displayText = resolveText(el);
                  const fittedSize = computeFittedFontSize(
                    displayText,
                    el.fontFamily || 'Arial',
                    el.fontSize || 16,
                    el.width,
                    el.bold,
                    el.italic,
                    el.autoShrink !== false
                  );
                  const fontStyle = `${el.italic ? 'italic ' : ''}${
                    el.bold ? 'bold' : 'normal'
                  }`.trim();

                  return (
                    <Group
                      key={el.id}
                      ref={(node) => {
                        if (node) shapeRefs.current[el.id] = node;
                      }}
                      x={el.x}
                      y={el.y}
                      width={el.width}
                      height={el.height}
                      draggable
                      onClick={() => onSelect(el.id)}
                      onTap={() => onSelect(el.id)}
                      onDragMove={handleDragMove}
                      onDragEnd={(e) => handleDragEnd(el, e)}
                      onTransformEnd={(e) => handleTransformEnd(el, e)}
                    >
                      <Rect
                        width={el.width}
                        height={el.height}
                        stroke={isSelected ? '#3b82f6' : 'rgba(59,130,246,0.25)'}
                        strokeWidth={1}
                        dash={[3, 3]}
                      />
                      <Text
                        text={displayText}
                        width={el.width}
                        height={el.height}
                        fontFamily={el.fontFamily || 'Arial'}
                        fontSize={fittedSize}
                        fontStyle={fontStyle}
                        fill={el.fill || '#111827'}
                        align={el.align || 'left'}
                        verticalAlign="middle"
                        padding={2}
                      />
                    </Group>
                  );
                }

                if (el.type === 'photo') {
                  const cornerRadius =
                    el.shape === 'circle'
                      ? Math.min(el.width, el.height) / 2
                      : el.shape === 'rounded'
                      ? 12
                      : 0;

                  return (
                    <Group
                      key={el.id}
                      ref={(node) => {
                        if (node) shapeRefs.current[el.id] = node;
                      }}
                      x={el.x}
                      y={el.y}
                      width={el.width}
                      height={el.height}
                      draggable
                      onClick={() => onSelect(el.id)}
                      onTap={() => onSelect(el.id)}
                      onDragMove={handleDragMove}
                      onDragEnd={(e) => handleDragEnd(el, e)}
                      onTransformEnd={(e) => handleTransformEnd(el, e)}
                    >
                      <Group
                        clipFunc={(ctx) => {
                          const r = Math.min(cornerRadius, el.width / 2, el.height / 2);
                          ctx.beginPath();
                          ctx.moveTo(r, 0);
                          ctx.lineTo(el.width - r, 0);
                          ctx.quadraticCurveTo(el.width, 0, el.width, r);
                          ctx.lineTo(el.width, el.height - r);
                          ctx.quadraticCurveTo(el.width, el.height, el.width - r, el.height);
                          ctx.lineTo(r, el.height);
                          ctx.quadraticCurveTo(0, el.height, 0, el.height - r);
                          ctx.lineTo(0, r);
                          ctx.quadraticCurveTo(0, 0, r, 0);
                          ctx.closePath();
                        }}
                      >
                        <Rect
                          width={el.width}
                          height={el.height}
                          fill="#e2e8f0"
                        />
                        <CroppedPhotoImage
                          filePath={currentPhotoPath}
                          width={el.width}
                          height={el.height}
                          cropMode={el.cropMode || 'smart'}
                          fallbackImg={studentPhotoImg}
                        />
                      </Group>
                      <Rect
                        width={el.width}
                        height={el.height}
                        cornerRadius={cornerRadius}
                        stroke={el.stroke || '#1e293b'}
                        strokeWidth={el.strokeWidth ?? 2}
                      />
                    </Group>
                  );
                }

                if (el.type === 'qr') {
                  const val =
                    currentRow && el.column && currentRow[el.column]
                      ? currentRow[el.column]
                      : el.column || 'ID';
                  return (
                    <Group
                      key={el.id}
                      ref={(node) => {
                        if (node) shapeRefs.current[el.id] = node;
                      }}
                      x={el.x}
                      y={el.y}
                      width={el.width}
                      height={el.height}
                      draggable
                      onClick={() => onSelect(el.id)}
                      onTap={() => onSelect(el.id)}
                      onDragMove={handleDragMove}
                      onDragEnd={(e) => handleDragEnd(el, e)}
                      onTransformEnd={(e) => handleTransformEnd(el, e)}
                    >
                      <Rect
                        width={el.width}
                        height={el.height}
                        fill="#ffffff"
                        stroke={isSelected ? '#0891b2' : 'rgba(8,145,178,0.45)'}
                        strokeWidth={1}
                        dash={isSelected ? [4, 2] : undefined}
                      />
                      <QrBarcodeImage
                        codeType={el.codeType || 'qr'}
                        value={val}
                        width={el.width}
                        height={el.height}
                      />
                    </Group>
                  );
                }

                if (el.type === 'signature') {
                  const hasLabel = Boolean(el.label && el.label.trim());
                  const labelH = hasLabel ? Math.max(12, Math.round((el.labelFontSize || 10) + 4)) : 0;
                  const imgH = Math.max(12, el.height - labelH);

                  return (
                    <Group
                      key={el.id}
                      ref={(node) => {
                        if (node) shapeRefs.current[el.id] = node;
                      }}
                      x={el.x}
                      y={el.y}
                      width={el.width}
                      height={el.height}
                      draggable
                      onClick={() => onSelect(el.id)}
                      onTap={() => onSelect(el.id)}
                      onDragMove={handleDragMove}
                      onDragEnd={(e) => handleDragEnd(el, e)}
                      onTransformEnd={(e) => handleTransformEnd(el, e)}
                    >
                      <Rect
                        width={el.width}
                        height={el.height}
                        fill={el.imageDataUrl ? 'transparent' : 'rgba(245,243,255,0.6)'}
                        stroke={
                          isSelected
                            ? '#7c3aed'
                            : el.imageDataUrl
                            ? 'rgba(124,58,237,0.22)'
                            : '#7c3aed'
                        }
                        strokeWidth={1}
                        dash={el.imageDataUrl && !isSelected ? [3, 3] : [4, 2]}
                      />
                      <SignatureGraphic
                        imageDataUrl={el.imageDataUrl}
                        width={el.width}
                        height={imgH}
                        removeWhiteBg={Boolean(el.removeWhiteBg)}
                        opacity={el.opacity ?? 1}
                        placeholderText={t.signaturePlaceholder}
                      />
                      {hasLabel && (
                        <Text
                          text={el.label}
                          x={0}
                          y={imgH}
                          width={el.width}
                          height={labelH}
                          fontSize={el.labelFontSize || 10}
                          fontFamily="Arial"
                          fontStyle="bold"
                          fill={el.labelColor || '#1e293b'}
                          align="center"
                          verticalAlign="middle"
                        />
                      )}
                    </Group>
                  );
                }

                return null;
              })}

              <Transformer
                ref={trRef}
                rotateEnabled={false}
                boundBoxFunc={(oldBox, newBox) => {
                  if (newBox.width < 24 || newBox.height < 18) return oldBox;
                  return newBox;
                }}
              />
            </Layer>
          </Stage>

          {/* Helpful prompt overlay when no background image is uploaded yet */}
          {!bgImage && elements.length === 0 && (
            <button
              onClick={onOpenDesignModal}
              className="absolute inset-0 bg-slate-900/10 hover:bg-slate-900/20 flex flex-col items-center justify-center gap-2 text-slate-700 transition-colors"
            >
              <div className="w-12 h-12 rounded-full bg-blue-600/15 text-blue-600 flex items-center justify-center">
                <Upload className="w-6 h-6" />
              </div>
              <span className="card-prompt-title text-sm font-bold text-slate-900">
                {activeSide === 'front' ? t.uploadPromptFront : t.uploadPromptBack}
              </span>
              <span className="card-prompt-sub text-xs font-medium text-slate-600">
                {t.clickToSelectBg}
              </span>
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
