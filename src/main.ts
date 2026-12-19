import { Engine } from './core/Engine';

function bootstrap(): void {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root');

  if (!canvas || !uiRoot) {
    throw new Error('Missing #game-canvas or #ui-root elements in index.html');
  }

  const engine = new Engine(canvas, uiRoot);
  engine.start();

  // Clean up on Vite HMR reload
  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      engine.dispose();
    });
  }
}

bootstrap();
