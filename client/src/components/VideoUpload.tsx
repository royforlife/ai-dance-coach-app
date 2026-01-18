import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Upload, X, CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface VideoUploadProps {
  onSuccess: (videoUrl: string) => void;
  onCancel: () => void;
}

export function VideoUpload({ onSuccess, onCancel }: VideoUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadMutation = trpc.video.upload.useMutation();
  const confirmMutation = trpc.video.confirmUpload.useMutation();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // Validate file type
    if (!selectedFile.type.startsWith("video/")) {
      setError("Please select a valid video file");
      return;
    }

    // Validate file size (max 100MB)
    const maxSize = 100 * 1024 * 1024;
    if (selectedFile.size > maxSize) {
      setError("File size must be less than 100MB");
      return;
    }

    setFile(selectedFile);
    setError("");
    
    // Auto-fill title from filename
    if (!title) {
      const fileName = selectedFile.name.replace(/\.[^/.]+$/, "");
      setTitle(fileName);
    }
  };

  const handleUpload = async () => {
    if (!file || !title) {
      setError("Please select a file and enter a title");
      return;
    }

    setUploading(true);
    setError("");

    try {
      // Step 1: Get upload URL
      const { fileKey, uploadUrl } = await uploadMutation.mutateAsync({
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
      });

      // Step 2: Upload to S3 (simulated with FormData)
      const formData = new FormData();
      formData.append("file", file);

      // Simulate upload progress
      const uploadInterval = setInterval(() => {
        setUploadProgress((prev) => Math.min(prev + 10, 90));
      }, 200);

      // TODO: Replace with actual S3 upload
      await new Promise((resolve) => setTimeout(resolve, 2000));
      clearInterval(uploadInterval);
      setUploadProgress(100);

      // Step 3: Confirm upload and save to database
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = async () => {
        window.URL.revokeObjectURL(video.src);
        const duration = Math.floor(video.duration);

        await confirmMutation.mutateAsync({
          fileKey,
          title,
          description,
          duration,
        });

        toast.success("Video uploaded successfully!");
        onSuccess(fileKey);
      };
      video.src = URL.createObjectURL(file);
    } catch (err: any) {
      setError(err.message || "Upload failed");
      toast.error("Upload failed");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <Card className="p-6 bg-slate-950/90 border-slate-800 backdrop-blur-xl max-w-md w-full mx-auto shadow-2xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-cyan-600/20 rounded-full">
            <Upload className="w-6 h-6 text-cyan-500" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Upload Dance Video</h3>
            <p className="text-sm text-slate-400">Max 100MB, MP4/WebM/MOV</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onCancel}>
          <X className="w-5 h-5 text-slate-400" />
        </Button>
      </div>

      <div className="space-y-4">
        {/* File Input */}
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handleFileSelect}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            className="w-full border-slate-700 text-slate-300 hover:bg-slate-800"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {file ? (
              <span className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                <span>{file.name}</span>
              </span>
            ) : (
              "Choose Video File"
            )}
          </Button>
        </div>

        {/* Title Input */}
        <div>
          <Label htmlFor="title" className="text-slate-300">
            Title
          </Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., My Dance Routine"
            className="bg-slate-900 border-slate-700 text-white"
            disabled={uploading}
          />
        </div>

        {/* Description Input */}
        <div>
          <Label htmlFor="description" className="text-slate-300">
            Description (Optional)
          </Label>
          <Input
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add a description..."
            className="bg-slate-900 border-slate-700 text-white"
            disabled={uploading}
          />
        </div>

        {/* Upload Progress */}
        {uploading && (
          <div className="space-y-2">
            <Progress value={uploadProgress} className="h-2" />
            <p className="text-xs text-slate-400 text-center">{uploadProgress}% uploaded</p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="flex items-center space-x-2 text-red-400 text-sm">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex space-x-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={uploading}
            className="flex-1 border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleUpload}
            disabled={!file || !title || uploading}
            className={cn(
              "flex-1 transition-all",
              file && title && !uploading
                ? "bg-cyan-600 hover:bg-cyan-700 text-white shadow-[0_0_15px_rgba(8,145,178,0.4)]"
                : "bg-slate-800 text-slate-500 cursor-not-allowed"
            )}
          >
            {uploading ? "Uploading..." : "Upload"}
          </Button>
        </div>
      </div>
    </Card>
  );
}
