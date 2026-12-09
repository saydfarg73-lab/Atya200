export interface DeliveryMetadata {
  archiveFileName: string;
  publicDownloadUrl: string;
  workspaceArchivePath: string;
  requestedPhonePath: string;
  phonePathAvailableInContainer: boolean;
  sizeBytes: number;
  sha256: string;
  generatedAt: string;
  includedFilesCount: number;
}

export const DELIVERY_METADATA: DeliveryMetadata = {
  archiveFileName: 'ATTYA_LEGAL_INTELLIGENCE_COMPLETE_DELIVERY.zip',
  publicDownloadUrl: '/ATTYA_LEGAL_INTELLIGENCE_COMPLETE_DELIVERY.zip',
  workspaceArchivePath: '/app/applet/delivery/ATTYA_LEGAL_INTELLIGENCE_COMPLETE_DELIVERY.zip',
  requestedPhonePath: '/storage/emulated/0/Download/ATTYA_LEGAL_INTELLIGENCE_COMPLETE_DELIVERY.zip',
  phonePathAvailableInContainer: false,
  sizeBytes: 0,
  sha256: '',
  generatedAt: '',
  includedFilesCount: 0,
};
