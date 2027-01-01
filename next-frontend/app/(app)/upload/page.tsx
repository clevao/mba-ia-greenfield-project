import { UploadScreen } from "@/components/upload/upload-screen";

export const metadata = { title: "Upload Video · StreamTube" };

export default function UploadPage() {
  return (
    <>
      <h1 className="text-h1">Upload Video</h1>
      <UploadScreen />
    </>
  );
}
