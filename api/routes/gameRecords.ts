import { Router, Request, Response } from 'express';
import { GameRecordStorage } from '../game/GameRecordStorage';

export function createGameRecordRoutes(recordStorage: GameRecordStorage): Router {
  const router = Router();

  router.get('/list', (_req: Request, res: Response) => {
    try {
      const records = recordStorage.getRecordList();
      res.json({ success: true, data: records });
    } catch (err) {
      console.error('Get record list error:', err);
      res.status(500).json({ success: false, error: '获取对局列表失败' });
    }
  });

  router.get('/:recordId', (req: Request, res: Response) => {
    try {
      const record = recordStorage.getRecord(req.params.recordId);
      if (!record) {
        res.status(404).json({ success: false, error: '对局记录不存在' });
        return;
      }
      res.json({ success: true, data: record });
    } catch (err) {
      console.error('Get record error:', err);
      res.status(500).json({ success: false, error: '获取对局记录失败' });
    }
  });

  router.get('/:recordId/export', (req: Request, res: Response) => {
    try {
      const record = recordStorage.getRecord(req.params.recordId);
      if (!record) {
        res.status(404).json({ success: false, error: '对局记录不存在' });
        return;
      }

      const text = GameRecordStorage.exportToText(record);
      const filename = `暗棋棋谱_${record.roomId}_${new Date(record.startTime).toISOString().slice(0, 10)}.txt`;

      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
      res.send(text);
    } catch (err) {
      console.error('Export record error:', err);
      res.status(500).json({ success: false, error: '导出棋谱失败' });
    }
  });

  return router;
}
