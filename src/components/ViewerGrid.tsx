import ViewportPane from './ViewportPane';
import { useStore, type ViewId } from '../store';

const ORDER: ViewId[] = ['axial', 'coronal', 'sagittal', '3d'];

export default function ViewerGrid() {
  const layout = useStore((s) => s.layout);
  const mainView = useStore((s) => s.mainView);

  // 1x3: main view large on the left, the other three stacked on the right
  let order = ORDER;
  if (layout === '1x3') order = [mainView, ...ORDER.filter((v) => v !== mainView)];
  const grid =
    layout === '1x1' ? 'grid-cols-1 grid-rows-1'
      : layout === '2x2' ? 'grid-cols-1 grid-rows-4 sm:grid-cols-2 sm:grid-rows-2'
        : 'grid-cols-[3fr_1fr] grid-rows-3';

  return (
    <div className={`grid h-full w-full gap-1 p-1 ${grid}`}>
      {order.map((v) => (
        <ViewportPane key={v} view={v} hidden={layout === '1x1' && v !== mainView} />
      ))}
    </div>
  );
}
