import { AlertCircle } from "lucide-react";
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert";
import { useErrorToast } from "@/hooks/use-toast";

export function FormError({ message }: { message?: string }) {
  useErrorToast(message);

  if (!message) {
    return null;
  }

  return (
    <Alert variant="destructive">
      <AlertCircle />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
