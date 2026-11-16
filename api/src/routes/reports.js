
 // Caminho: api/src/routes/reports.js
import { Router } from 'express';
import { Timestamp } from 'firebase-admin/firestore';
import { adminDb } from '../firebaseAdmin.js';

const router = Router();

router.get('/summary', async (req, res) => {
  try {
    const days = Number(req.query.days ?? 30);

    if (![7, 30].includes(days)) {
      return res.status(400).json({
        error: 'O período deve ser de 7 ou 30 dias.',
      });
    }

    const startDate = new Date();
    startDate.setHours(0, 0, 0, 0);
    startDate.setDate(startDate.getDate() - (days - 1));

    const snapshot = await adminDb
      .collection('users')
      .doc(req.user.uid)
      .collection('sales')
      .where('createdAt', '>=', Timestamp.fromDate(startDate))
      .orderBy('createdAt', 'desc')
      .get();

    const sales = snapshot.docs.map((document) => {
      const data = document.data();

      return {
        id: document.id,
        total: Number(data.total) || 0,
        payment: data.payment || '',
        items: Array.isArray(data.items)
          ? data.items.map((item) => ({
              productId: item.productId || '',
              name: item.name || 'Produto sem nome',
              qty: Number(item.qty) || 0,
            }))
          : [],
        createdAt: data.createdAt?.toDate
          ? data.createdAt.toDate().toISOString()
          : null,
      };
    });

    const validSales = sales.filter(
      (sale) =>
        sale.createdAt &&
        Number.isFinite(sale.total) &&
        sale.total >= 0
    );

    const revenueCents = validSales.reduce(
      (sum, sale) => sum + Math.round(sale.total * 100),
      0
    );

    const salesCount = validSales.length;
    const revenue = revenueCents / 100;
    const averageTicket =
      salesCount > 0
        ? Math.round(revenueCents / salesCount) / 100
        : 0;

    return res.json({
      periodDays: days,
      salesCount,
      revenue,
      averageTicket,
      sales: validSales,
    });
  } catch (error) {
    console.error(
      'Erro ao gerar relatório:',
      error.code || error.message
    );

    return res.status(500).json({
      error: 'Não foi possível gerar o relatório. Tente novamente.',
    });
  }
});

export default router;
