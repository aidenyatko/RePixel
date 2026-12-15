import {
  FlipType,
  ImageManipulator,
  SaveFormat,
} from 'expo-image-manipulator';

export type PipelineStep = {
  label: string;
  flip?: FlipType;
  format?: SaveFormat;
};

export const pipelineSteps: PipelineStep[] = [
  { label: 'Зеркалим по оси X', flip: FlipType.Horizontal },
  { label: 'Переводим в JPG', format: SaveFormat.JPEG },
  { label: 'Зеркалим по оси X', flip: FlipType.Horizontal, format: SaveFormat.JPEG },
  { label: 'Переводим в WebP', format: SaveFormat.WEBP },
  { label: 'Зеркалим по оси Y', flip: FlipType.Vertical, format: SaveFormat.WEBP },
  { label: 'Переводим в PNG', format: SaveFormat.PNG },
  { label: 'Зеркалим по оси Y', flip: FlipType.Vertical, format: SaveFormat.PNG },
];

export type PipelineFormat = SaveFormat;

export function detectInitialFormat(
  mimeType?: string | null,
  fileName?: string | null,
): PipelineFormat {
  const sourceHint = `${mimeType ?? ''} ${fileName ?? ''}`.toLowerCase();

  if (sourceHint.includes('png')) {
    return SaveFormat.PNG;
  }

  if (sourceHint.includes('webp')) {
    return SaveFormat.WEBP;
  }

  return SaveFormat.JPEG;
}

export async function processImage(
  sourceUri: string,
  initialFormat: PipelineFormat,
  onStepComplete: (completedStep: number, outputUri: string) => void,
): Promise<string> {
  let currentUri = sourceUri;
  let currentFormat = initialFormat;

  for (let index = 0; index < pipelineSteps.length; index += 1) {
    const step = pipelineSteps[index];
    const outputFormat = step.format ?? currentFormat;
    const context = ImageManipulator.manipulate(currentUri);

    if (step.flip) {
      context.flip(step.flip);
    }

    const renderedImage = await context.renderAsync().finally(() => context.release());
    const result = await renderedImage.saveAsync({
      format: outputFormat,
      compress: outputFormat === SaveFormat.PNG ? 1 : 0.95,
    }).finally(() => renderedImage.release());

    currentUri = result.uri;
    currentFormat = outputFormat;
    onStepComplete(index + 1, currentUri);
  }

  return currentUri;
}
