import { useState } from 'react';
import { Upload, CheckCircle, XCircle, Loader, Lock, LogIn } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface FileStatus {
  file: File;
  status: 'pending' | 'uploading' | 'success' | 'error';
  message?: string;
}

export default function AudioUpload() {
  const { user, isAdmin, loading } = useAuth();
  const [files, setFiles] = useState<FileStatus[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const isValidFile = (file: File) =>
    file.type === 'audio/mpeg' ||
    file.name.endsWith('.mp3') ||
    file.type === 'image/png' ||
    file.name.endsWith('.png') ||
    file.type === 'image/jpeg' ||
    file.name.endsWith('.jpg') ||
    file.name.endsWith('.jpeg');

  const getBucket = (file: File): string => {
    if (file.type === 'audio/mpeg' || file.name.endsWith('.mp3')) return 'listening-audio';
    return 'images';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFiles = Array.from(e.dataTransfer.files).filter(isValidFile);
    addFiles(droppedFiles);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files).filter(isValidFile);
      addFiles(selectedFiles);
    }
  };

  const addFiles = (newFiles: File[]) => {
    const fileStatuses: FileStatus[] = newFiles.map(file => ({
      file,
      status: 'pending'
    }));
    setFiles(prev => [...prev, ...fileStatuses]);
  };

  const uploadAll = async () => {
    for (let i = 0; i < files.length; i++) {
      if (files[i].status === 'success') continue;

      setFiles(prev => prev.map((f, idx) =>
        idx === i ? { ...f, status: 'uploading' } : f
      ));

      try {
        const bucket = getBucket(files[i].file);
        const { error } = await supabase.storage
          .from(bucket)
          .upload(files[i].file.name, files[i].file, {
            cacheControl: '3600',
            upsert: true
          });

        if (error) throw error;

        setFiles(prev => prev.map((f, idx) =>
          idx === i ? { ...f, status: 'success', message: 'Uploaded successfully' } : f
        ));
      } catch (error: any) {
        setFiles(prev => prev.map((f, idx) =>
          idx === i ? { ...f, status: 'error', message: error.message } : f
        ));
      }
    }
  };

  const clearFiles = () => {
    setFiles([]);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-teal-400 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-red-700 rounded-full flex items-center justify-center">
              <LogIn className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">Login Required</h1>
          <p className="text-gray-600 dark:text-gray-400">Please sign in to access this page.</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-red-700 rounded-full flex items-center justify-center">
              <Lock className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">Access Denied</h1>
          <p className="text-gray-600 dark:text-gray-400">This page is restricted to admin users only.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
            Upload Files
          </h1>

          <div className="bg-sky-50 dark:bg-sky-900/20 border-l-4 border-sky-500 p-4 mb-6">
            <h3 className="font-semibold text-sky-900 dark:text-sky-100 mb-2">
              Instructions:
            </h3>
            <ol className="list-decimal list-inside text-sky-800 dark:text-sky-200 space-y-1">
              <li>Select or drag & drop your MP3, PNG, or JPEG files below</li>
              <li>Click "Upload All Files" to upload to Supabase Storage</li>
              <li>MP3 files go to the listening-audio bucket; images go to the images bucket</li>
            </ol>
          </div>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => document.getElementById('fileInput')?.click()}
            className={`border-3 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-sky-500 bg-sky-50 dark:bg-sky-900/20'
                : 'border-gray-300 dark:border-gray-600 hover:border-sky-400 hover:bg-gray-50 dark:hover:bg-gray-700/50'
            }`}
          >
            <Upload className="mx-auto h-16 w-16 text-gray-400 mb-4" />
            <p className="text-gray-600 dark:text-gray-400 text-lg">
              Click to select files or drag & drop MP3, PNG, or JPEG files here
            </p>
            <input
              type="file"
              id="fileInput"
              accept=".mp3,audio/mpeg,.png,image/png,.jpg,.jpeg,image/jpeg"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {files.length > 0 && (
            <div className="mt-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Selected Files ({files.length})
                </h3>
                <button
                  onClick={clearFiles}
                  className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                >
                  Clear All
                </button>
              </div>

              <div className="space-y-3 mb-6">
                {files.map((fileStatus, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 dark:text-white">
                        {fileStatus.file.name}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {(fileStatus.file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {fileStatus.status === 'pending' && (
                        <span className="px-3 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 rounded-full text-sm font-medium">
                          Pending
                        </span>
                      )}
                      {fileStatus.status === 'uploading' && (
                        <span className="flex items-center gap-2 px-3 py-1 bg-sky-100 dark:bg-sky-900/30 text-sky-800 dark:text-sky-300 rounded-full text-sm font-medium">
                          <Loader className="h-4 w-4 animate-spin" />
                          Uploading
                        </span>
                      )}
                      {fileStatus.status === 'success' && (
                        <span className="flex items-center gap-2 px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded-full text-sm font-medium">
                          <CheckCircle className="h-4 w-4" />
                          Uploaded
                        </span>
                      )}
                      {fileStatus.status === 'error' && (
                        <span className="flex items-center gap-2 px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 rounded-full text-sm font-medium">
                          <XCircle className="h-4 w-4" />
                          Failed
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={uploadAll}
                disabled={files.every(f => f.status === 'success')}
                className="w-full bg-sky-600 hover:bg-sky-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors disabled:cursor-not-allowed"
              >
                Upload All Files
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
