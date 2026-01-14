'use client';

import { useState } from 'react';
import { X, Upload, Image as ImageIcon, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

interface UploadDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess: (imageUrl: string, fileKey: string, extractedCount?: number) => void;
}

export default function UploadDialog({ isOpen, onClose, onUploadSuccess }: UploadDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // 验证文件类型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(selectedFile.type)) {
      setError('请上传图片文件（支持 JPG、PNG、GIF、WebP 格式）');
      return;
    }

    // 验证文件大小（10MB）
    const maxSize = 10 * 1024 * 1024;
    if (selectedFile.size > maxSize) {
      setError('文件大小不能超过 10MB');
      return;
    }

    setError('');
    setFile(selectedFile);
    setUploadSuccess(false);

    // 生成预览
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setError('');

    try {
      console.log('开始上传文件:', file.name, file.type, file.size);

      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      console.log('响应状态:', response.status);

      const result = await response.json();
      console.log('响应数据:', result);

      if (!response.ok) {
        // 显示详细的错误信息
        const errorMessage = result.details
          ? `${result.error}：${result.details}`
          : result.error || '上传失败';
        throw new Error(errorMessage);
      }

      setUploadSuccess(true);
      onUploadSuccess(result.imageUrl, result.fileKey, result.extractedCount);

      // 3秒后自动关闭
      setTimeout(() => {
        handleClose();
      }, 3000);
    } catch (err) {
      console.error('上传错误:', err);
      setError(err instanceof Error ? err.message : '上传失败，请稍后重试');
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setPreview('');
    setError('');
    setUploadSuccess(false);
    onClose();
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(droppedFile);
      input.files = dataTransfer.files;

      const event = {
        target: { files: input.files }
      } as unknown as React.ChangeEvent<HTMLInputElement>;

      handleFileSelect(event);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900">上传题目图片</h2>
          <button
            onClick={handleClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {!file ? (
            // Upload Area
            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center transition-colors hover:border-blue-400 hover:bg-blue-50"
            >
              <input
                type="file"
                id="file-upload"
                className="hidden"
                accept="image/jpeg,image/png,image/jpg,image/gif,image/webp"
                onChange={handleFileSelect}
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <div className="flex flex-col items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                    <Upload className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      点击或拖拽图片到此处上传
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      支持 JPG、PNG、GIF、WebP 格式，最大 10MB
                    </p>
                  </div>
                </div>
              </label>
            </div>
          ) : (
            // Preview Area
            <div className="space-y-4">
              <div className="relative">
                {preview ? (
                  <img
                    src={preview}
                    alt="预览"
                    className="w-full rounded-xl border object-contain"
                    style={{ maxHeight: '300px' }}
                  />
                ) : (
                  <div className="flex h-64 items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50">
                    <p className="text-sm text-gray-500">加载预览中...</p>
                  </div>
                )}
                {uploadSuccess && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/70">
                    <div className="text-center">
                      <CheckCircle className="mx-auto h-16 w-16 text-green-500" />
                      <p className="mt-3 text-lg font-semibold text-white">上传成功</p>
                      <p className="text-sm text-gray-200">AI 正在识别题目...</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-gray-400" />
                  <span className="text-sm text-gray-700 truncate max-w-[200px]">{file.name}</span>
                </div>
                <span className="text-xs text-gray-500">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </span>
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3">
                  <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setFile(null);
                    setPreview('');
                    setError('');
                  }}
                  disabled={uploading}
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  重新选择
                </button>
                <button
                  onClick={handleUpload}
                  disabled={uploading || uploadSuccess}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      上传中...
                    </>
                  ) : uploadSuccess ? (
                    <>
                      <CheckCircle className="h-4 w-4" />
                      上传成功
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      上传
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
