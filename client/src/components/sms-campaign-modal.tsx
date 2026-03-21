import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Send, Image } from "lucide-react";

interface SMSCampaignModalProps {
  campaignId: string;
  isOpen: boolean;
  onClose: () => void;
}

export function SMSCampaignModal({ campaignId, isOpen, onClose }: SMSCampaignModalProps) {
  const [phoneNumbers, setPhoneNumbers] = useState("");
  const [message, setMessage] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [isDrip, setIsDrip] = useState(false);
  const [dripCount, setDripCount] = useState(3);

  const sendSMSMutation = useMutation({
    mutationFn: async () => {
      const phones = phoneNumbers.split("\n").map((p) => p.trim()).filter(Boolean);
      const res = await fetch(`/api/client/campaigns/${campaignId}/send-sms`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumbers: phones,
          message,
          mediaUrl: mediaUrl || null,
          isDrip,
          dripCount: isDrip ? dripCount : 1,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to send SMS");
      }
      return res.json();
    },
    onSuccess: () => {
      onClose();
      setPhoneNumbers("");
      setMessage("");
      setMediaUrl("");
      setIsDrip(false);
      setDripCount(3);
      alert("SMS campaign sent successfully!");
    },
  });

  const phoneCount = phoneNumbers.split("\n").filter(Boolean).length;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass-card border-0 max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle style={{ color: "#fefefd" }}>Send SMS/MMS Campaign</DialogTitle>
          <DialogDescription style={{ color: "rgba(254, 254, 253, 0.5)" }}>
            Send text messages to potential customers
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div>
            <Label htmlFor="phones" style={{ color: "#fefefd" }}>
              Phone Numbers (one per line)
            </Label>
            <Textarea
              id="phones"
              data-testid="textarea-phone-numbers"
              rows={5}
              value={phoneNumbers}
              onChange={(e) => setPhoneNumbers(e.target.value)}
              placeholder={"+14155551234\n+14155555678\n+14155559999"}
              className="mt-2 bg-white/5 border-white/10 text-white font-mono"
            />
            <p className="text-xs mt-1" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
              {phoneCount} number{phoneCount !== 1 ? "s" : ""}
            </p>
          </div>

          <div>
            <Label htmlFor="message" style={{ color: "#fefefd" }}>
              Message ({message.length}/160 characters)
            </Label>
            <Textarea
              id="message"
              data-testid="textarea-sms-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={160}
              placeholder="Check out our special offer! Visit us today."
              className="mt-2 bg-white/5 border-white/10 text-white"
            />
          </div>

          <div>
            <Label htmlFor="media" style={{ color: "#fefefd" }}>
              Image URL (Optional - for MMS)
            </Label>
            <div className="relative mt-2">
              <Image className="absolute left-3 top-3 h-5 w-5" style={{ color: "rgba(254, 254, 253, 0.5)" }} />
              <Input
                id="media"
                data-testid="input-media-url"
                type="url"
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                placeholder="https://example.com/flyer.jpg"
                className="pl-10 bg-white/5 border-white/10 text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-4 rounded-lg" style={{ background: "rgba(255, 255, 255, 0.05)" }}>
            <div>
              <Label style={{ color: "#fefefd" }}>Drip Campaign</Label>
              <p className="text-sm mt-1" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                Send multiple messages over time (1 hour intervals)
              </p>
            </div>
            <Switch
              checked={isDrip}
              onCheckedChange={setIsDrip}
              data-testid="switch-drip"
            />
          </div>

          {isDrip && (
            <div>
              <Label htmlFor="dripCount" style={{ color: "#fefefd" }}>
                Number of Messages
              </Label>
              <Input
                id="dripCount"
                data-testid="input-drip-count"
                type="number"
                min="2"
                max="10"
                value={dripCount}
                onChange={(e) => setDripCount(parseInt(e.target.value))}
                className="mt-2 bg-white/5 border-white/10 text-white"
              />
            </div>
          )}

          {sendSMSMutation.isError && (
            <p className="text-sm" style={{ color: "#EF4444" }}>
              {(sendSMSMutation.error as Error).message}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={onClose}
              className="px-6 py-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
              style={{ color: "#fefefd" }}
            >
              Cancel
            </button>
            <div className="button-container">
              <div className="corner corner-tl"></div>
              <div className="corner corner-tr"></div>
              <div className="corner corner-bl"></div>
              <div className="corner corner-br"></div>
              <div className="button-inner-border">
                <button
                  data-testid="button-send-sms"
                  onClick={() => sendSMSMutation.mutate()}
                  disabled={sendSMSMutation.isPending || !message || !phoneNumbers}
                  className="advertise-button flex items-center gap-2"
                  style={{ padding: "12px 32px" }}
                >
                  {sendSMSMutation.isPending ? (
                    <>Sending...</>
                  ) : (
                    <>
                      <Send className="h-5 w-5" />
                      Send Campaign
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
