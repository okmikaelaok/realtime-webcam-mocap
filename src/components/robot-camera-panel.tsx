import { Panel } from "./panel";

interface RobotCameraPanelProps {
  className?: string;
}

export function RobotCameraPanel({ className }: RobotCameraPanelProps) {
  return (
    <Panel title="Robot camera" className={className}>
      <div className="absolute inset-3 flex items-center justify-center rounded-lg border-2 border-dashed border-border p-4 text-center">
        <p className="text-sm text-muted-foreground">
          Not available in Avatar test mode
        </p>
      </div>
    </Panel>
  );
}
