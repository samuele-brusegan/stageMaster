import { test, expect, APIRequestContext } from '@playwright/test';

async function post(api: APIRequestContext, path: string, data: object) {
  const response = await api.post(path, { data });
  expect(response.ok(), await response.text()).toBeTruthy();
  return response.json();
}

for (const pauseType of ['delay', 'manual_pause'] as const) {
  test(`sequenza: ${pauseType} mantiene una scena alla volta e oscura la pausa`, async ({ request }) => {
    const project = await post(request, '/api/cueflow/projects', { nome: 'Test sequenza temporaneo', screens: ['Test'] });
    const pid = project.id;
    try {
      const screens = await (await request.get(`/api/cueflow/screens?project_id=${pid}`)).json();
      const sceneIds: number[] = [];
      for (const nome of ['Prima', 'Seconda']) {
        const scene = await post(request, '/api/cueflow/scenes/save', { project_id: pid, nome });
        sceneIds.push(scene.id);
        await post(request, '/api/cueflow/scene-items/save', { scene_id: scene.id, items: [{ tipo: 'clock', screen_id: screens.data[0].id, durata_sec: 0.5, config: { screen_ids: [screens.data[0].id] } }] });
      }
      await post(request, '/api/cueflow/scaletta/items-save', { project_id: pid, items: [
        { tipo: 'scene', scene_id: sceneIds[0], ordine: 0, config: { sequenza: true } },
        { tipo: pauseType, durata_sec: pauseType === 'delay' ? 1 : null, ordine: 1, config: { sequenza: true } },
        { tipo: 'scene', scene_id: sceneIds[1], ordine: 2, config: { sequenza: true } },
      ] });
      await post(request, '/api/cueflow/execution', { project_id: pid, command: 'simulation_start' });
      const observed: Array<{ runs: any[], black_screen: boolean, waiting_manual_pause: boolean }> = [];
      await expect.poll(async () => {
        const s = await (await request.get(`/api/cueflow/execution/state?project_id=${pid}`)).json();
        observed.push(s);
        expect(s.runs.filter((r: any) => r.kind === 'scene').length).toBeLessThanOrEqual(1);
        return s.black_screen;
      }, { timeout: 10000, intervals: [100] }).toBe(true);
      if (pauseType === 'manual_pause') {
        expect(observed[observed.length - 1].waiting_manual_pause).toBe(true);
        await post(request, '/api/cueflow/execution', { project_id: pid, command: 'prosegui' });
      }
      await expect.poll(async () => {
        const s = await (await request.get(`/api/cueflow/execution/state?project_id=${pid}`)).json();
        return s.runs.some((r: any) => r.scene_id === sceneIds[1]) && !s.black_screen;
      }, { timeout: 10000, intervals: [100] }).toBe(true);
      expect(observed.some(s => s.runs.some((r: any) => r.scene_id === sceneIds[0]))).toBe(true);
    } finally {
      await request.post('/api/cueflow/execution', { data: { project_id: pid, command: 'stop' } });
      await request.post('/api/cueflow/project/delete', { data: { id: pid } });
    }
  });
}
