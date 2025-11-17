import { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle } from 'lucide-react';

interface DocumentUploadProps {
  onUpload: (file: File) => Promise<void>;
  loading?: boolean;
}

export function DocumentUpload({ onUpload, loading }: DocumentUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [uploadMessage, setUploadMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      await handleFile(files[0]);
    }
  };

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    const files = e.target.files;
    if (files && files[0]) {
      await handleFile(files[0]);
    }
  };

  const handleFile = async (file: File) => {
    if (!file.name.endsWith('.md')) {
      setUploadStatus('error');
      setUploadMessage('Please upload a .md file');
      return;
    }

    try {
      setUploadStatus('idle');
      await onUpload(file);
      setUploadStatus('success');
      setUploadMessage(`${file.name} uploaded successfully!`);

      setTimeout(() => {
        setUploadStatus('idle');
        setUploadMessage('');
      }, 3000);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      setUploadStatus('error');
      setUploadMessage('Failed to upload file');
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full">
      <div
        className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-all ${
          dragActive
            ? 'border-primary-500 bg-primary-50'
            : uploadStatus === 'success'
            ? 'border-green-500 bg-green-50'
            : uploadStatus === 'error'
            ? 'border-red-500 bg-red-50'
            : 'border-gray-300 hover:border-primary-400'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".md"
          onChange={handleChange}
          disabled={loading}
        />

        <div className="flex flex-col items-center space-y-4">
          {uploadStatus === 'success' ? (
            <CheckCircle className="w-12 h-12 text-green-600" />
          ) : uploadStatus === 'error' ? (
            <AlertCircle className="w-12 h-12 text-red-600" />
          ) : (
            <Upload className="w-12 h-12 text-gray-400" />
          )}

          <div>
            {uploadStatus === 'idle' ? (
              <>
                <p className="text-lg font-medium text-gray-700 mb-2">
                  Drop your markdown file here
                </p>
                <p className="text-sm text-gray-500 mb-4">or</p>
                <button
                  type="button"
                  onClick={handleButtonClick}
                  disabled={loading}
                  className="btn-primary"
                >
                  <FileText className="w-4 h-4 inline mr-2" />
                  Choose File
                </button>
                <p className="text-xs text-gray-500 mt-3">
                  Supported: .md files up to 10MB
                </p>
              </>
            ) : (
              <p
                className={`text-lg font-medium ${
                  uploadStatus === 'success' ? 'text-green-700' : 'text-red-700'
                }`}
              >
                {uploadMessage}
              </p>
            )}
          </div>

          {loading && (
            <div className="flex items-center space-x-2 text-primary-600">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-600" />
              <span>Processing document...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
