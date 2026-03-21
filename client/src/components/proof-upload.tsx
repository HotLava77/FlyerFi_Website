import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Camera, X, CheckCircle } from "lucide-react";
import { useMutation } from "@tanstack/react-query";

interface ProofUploadProps {
  jobId: string;
  onComplete: () => void;
}

export function ProofUpload({ jobId, onComplete }: ProofUploadProps) {
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      photos.forEach((photo, index) => {
        formData.append(`photo${index}`, photo);
      });
      formData.append("notes", notes);
      formData.append("jobId", jobId);

      const res = await fetch(`/api/contractor/jobs/${jobId}/submit-proof`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      if (!res.ok) throw new Error("Failed to upload proof");
      return res.json();
    },
    onSuccess: () => {
      onComplete();
    },
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const newPhotos = [...photos, ...files].slice(0, 5);
    setPhotos(newPhotos);
    const newPreviews = newPhotos.map((file) => URL.createObjectURL(file));
    setPreviews(newPreviews);
  };

  const removePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
    setPreviews(previews.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    if (photos.length === 0) {
      alert("Please upload at least one photo");
      return;
    }
    uploadMutation.mutate();
  };

  return (
    <Card className="glass-card border-0">
      <CardHeader>
        <CardTitle style={{ color: "#fefefd" }}>Submit Proof of Delivery</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: "#fefefd" }}>
            Upload Photos (Max 5) *
          </label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {previews.map((preview, index) => (
              <div key={index} className="relative group">
                <img
                  src={preview}
                  alt={`Proof ${index + 1}`}
                  className="w-full h-32 object-cover rounded-lg"
                />
                <button
                  onClick={() => removePhoto(index)}
                  className="absolute top-2 right-2 p-1 rounded-full bg-red-500 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}

            {photos.length < 5 && (
              <button
                data-testid="button-add-photo"
                onClick={() => fileInputRef.current?.click()}
                className="h-32 border-2 border-dashed border-white/20 rounded-lg flex flex-col items-center justify-center hover:bg-white/5 transition-colors"
              >
                <Camera className="h-8 w-8 mb-2" style={{ color: "#708bfc" }} />
                <span className="text-sm" style={{ color: "rgba(254, 254, 253, 0.7)" }}>Add Photo</span>
              </button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            multiple
            className="hidden"
            onChange={handleFileSelect}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: "#fefefd" }}>
            Notes (Optional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            placeholder="Any issues or special notes about this delivery..."
            className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-blue-500"
            data-testid="textarea-proof-notes"
          />
        </div>

        <div className="flex justify-end">
          <div className="button-container">
            <div className="corner corner-tl"></div>
            <div className="corner corner-tr"></div>
            <div className="corner corner-bl"></div>
            <div className="corner corner-br"></div>
            <div className="button-inner-border">
              <button
                data-testid="button-submit-proof"
                onClick={handleSubmit}
                disabled={uploadMutation.isPending || photos.length === 0}
                className="advertise-button flex items-center gap-2"
                style={{ padding: "14px 32px" }}
              >
                {uploadMutation.isPending ? (
                  <>Uploading...</>
                ) : (
                  <>
                    <CheckCircle className="h-5 w-5" />
                    Submit Proof
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
