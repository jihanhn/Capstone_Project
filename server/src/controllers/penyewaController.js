const { db } = require('../database/db');

const getAllPenyewa = async (req, res) => {
  try {
    const penyewa = await db.allAsync(`
      SELECT p.*,
        CASE 
          WHEN p.status_sewa = 'Tidak Aktif' THEN 'Tidak Aktif'
          WHEN p.tgl_keluar_aktual IS NOT NULL AND p.tgl_keluar_aktual <= CURRENT_DATE THEN 'Tidak Aktif'
          WHEN p.tgl_selesai_sewa IS NOT NULL AND p.tgl_selesai_sewa < CURRENT_DATE THEN 'Tidak Aktif'
          WHEN p.kode_kontrakan IS NULL AND p.status_sewa != 'Aktif' THEN 'Tidak Aktif'
          ELSE 'Aktif'
        END as status_berjalan
      FROM tbl_penyewa p
      ORDER BY p.id_penyewa ASC
    `);

    // Ambil seluruh relasi unit aktif dari tbl_penyewa_unit
    const allUnits = await db.allAsync(`
      SELECT pu.id_penyewa, pu.kode_kontrakan, pu.status_sewa, k.nama_kontrakan, k.harga_saat_ini
      FROM tbl_penyewa_unit pu
      JOIN tbl_kontrakan k ON pu.kode_kontrakan = k.kode_kontrakan
      ORDER BY pu.kode_kontrakan ASC
    `);

    const unitsByTenant = {};
    for (const u of allUnits) {
      if (!unitsByTenant[u.id_penyewa]) unitsByTenant[u.id_penyewa] = [];
      unitsByTenant[u.id_penyewa].push({
        kode_kontrakan: u.kode_kontrakan,
        nama_kontrakan: u.nama_kontrakan,
        harga_saat_ini: parseFloat(u.harga_saat_ini) || 0,
        status_sewa: u.status_sewa
      });
    }

    const enriched = penyewa.map(p => {
      const rentedUnits = (unitsByTenant[p.id_penyewa] || []).filter(u => u.status_sewa === 'Aktif');
      
      let finalUnitList = rentedUnits;
      if (finalUnitList.length === 0 && p.kode_kontrakan) {
        const kodes = String(p.kode_kontrakan).split(',').map(s => s.trim()).filter(Boolean);
        finalUnitList = kodes.map(k => ({
          kode_kontrakan: k,
          nama_kontrakan: `Unit ${k}`,
          harga_saat_ini: 0,
          status_sewa: p.status_sewa
        }));
      }

      const kodeStr = finalUnitList.map(u => u.kode_kontrakan).join(', ') || p.kode_kontrakan || '';
      const namaUnitStr = finalUnitList.map(u => u.nama_kontrakan).join(', ') || '';
      const totalHarga = finalUnitList.reduce((sum, u) => sum + (u.harga_saat_ini || 0), 0);

      return {
        ...p,
        unit_list: finalUnitList,
        total_unit_disewa: finalUnitList.length,
        kode_unit_sekarang: kodeStr,
        nama_kontrakan: namaUnitStr,
        harga_sewa_bulan: totalHarga
      };
    });

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Helper untuk auto-generate ID Penyewa berurutan dengan format standar P001, P002, dst.
const getNextPenyewaId = async () => {
  const rows = await db.allAsync('SELECT id_penyewa FROM tbl_penyewa');
  let maxNum = 0;
  for (const r of rows) {
    if (!r.id_penyewa) continue;
    const match = r.id_penyewa.match(/^P(?:YW-?)?(\d+)$/i) || r.id_penyewa.match(/(\d+)/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  }

  let nextNum = maxNum + 1;
  let candidateId = `P${String(nextNum).padStart(3, '0')}`;

  const existingIds = new Set(rows.map(r => (r.id_penyewa ? String(r.id_penyewa).toUpperCase().trim() : '')));
  while (existingIds.has(candidateId.toUpperCase())) {
    nextNum++;
    candidateId = `P${String(nextNum).padStart(3, '0')}`;
  }

  return candidateId;
};

const getNextId = async (req, res) => {
  try {
    const nextId = await getNextPenyewaId();
    res.json({ nextId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const parseUnitList = (kode_kontrakan, kode_kontrakan_list) => {
  if (Array.isArray(kode_kontrakan_list) && kode_kontrakan_list.length > 0) {
    return kode_kontrakan_list.map(s => String(s).trim()).filter(Boolean);
  }
  if (kode_kontrakan && String(kode_kontrakan).trim() !== '') {
    return String(kode_kontrakan).split(',').map(s => s.trim()).filter(Boolean);
  }
  return [];
};

const createPenyewa = async (req, res) => {
  try {
    let { id_penyewa, nama_penyewa, no_hp, asal_ktp, tgl_mulai_sewa, tgl_selesai_sewa, kode_kontrakan, kode_kontrakan_list } = req.body;
    if (!nama_penyewa || !no_hp || !tgl_mulai_sewa) {
      return res.status(400).json({ error: 'Nama, no HP, dan tanggal mulai sewa wajib diisi' });
    }

    if (
      !id_penyewa || 
      String(id_penyewa).trim() === '' || 
      String(id_penyewa).trim().toUpperCase() === 'AUTO' ||
      String(id_penyewa).trim().toUpperCase().startsWith('MEMUAT')
    ) {
      id_penyewa = await getNextPenyewaId();
    } else {
      id_penyewa = id_penyewa.toUpperCase().trim();
    }

    const cleanTglSelesai = tgl_selesai_sewa && String(tgl_selesai_sewa).trim() !== '' ? tgl_selesai_sewa : null;
    const unitList = parseUnitList(kode_kontrakan, kode_kontrakan_list);
    const kodeKontrakanStr = unitList.join(', ') || null;

    await db.runAsync(
      'INSERT INTO tbl_penyewa (id_penyewa, nama_penyewa, no_hp, asal_ktp, tgl_mulai_sewa, tgl_selesai_sewa, kode_kontrakan, status_sewa, tgl_keluar_aktual) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id_penyewa, nama_penyewa.trim(), no_hp.trim(), asal_ktp ? asal_ktp.trim() : null, tgl_mulai_sewa, cleanTglSelesai, kodeKontrakanStr, 'Aktif', null]
    );

    // Simpan relasi unit ke tbl_penyewa_unit
    for (const k of unitList) {
      await db.runAsync(`
        INSERT INTO tbl_penyewa_unit (id_penyewa, kode_kontrakan, tgl_mulai_sewa, tgl_selesai_sewa, status_sewa)
        VALUES (?, ?, ?, ?, 'Aktif')
        ON CONFLICT (id_penyewa, kode_kontrakan) DO UPDATE
        SET status_sewa = 'Aktif', tgl_mulai_sewa = EXCLUDED.tgl_mulai_sewa, tgl_selesai_sewa = EXCLUDED.tgl_selesai_sewa
      `, [id_penyewa, k, tgl_mulai_sewa, cleanTglSelesai]);

      await db.runAsync(`
        UPDATE tbl_kontrakan 
        SET status_unit = CASE WHEN status_unit = 'Dalam Perbaikan' THEN 'Dalam Perbaikan' ELSE 'Terisi' END,
            tgl_kosong_sejak = NULL
        WHERE kode_kontrakan = ?
      `, [k]);
    }

    res.status(201).json({ message: 'Penyewa berhasil ditambahkan', id_penyewa });
  } catch (err) {
    if (err.message.includes('UNIQUE') || err.message.includes('duplicate')) {
      return res.status(400).json({ error: 'ID Penyewa sudah terdaftar, silakan coba lagi' });
    }
    res.status(500).json({ error: err.message });
  }
};

const updatePenyewa = async (req, res) => {
  try {
    const { id } = req.params;
    const { nama_penyewa, no_hp, asal_ktp, tgl_mulai_sewa, tgl_selesai_sewa, kode_kontrakan, kode_kontrakan_list } = req.body;

    const oldPenyewa = await db.getAsync('SELECT * FROM tbl_penyewa WHERE id_penyewa = ?', [id]);
    if (!oldPenyewa) {
      return res.status(404).json({ error: 'Data penyewa tidak ditemukan' });
    }

    const cleanTglSelesai = tgl_selesai_sewa && String(tgl_selesai_sewa).trim() !== '' ? tgl_selesai_sewa : null;
    const cleanAsalKtp = asal_ktp && String(asal_ktp).trim() !== '' ? asal_ktp.trim() : null;
    const newUnitList = parseUnitList(kode_kontrakan, kode_kontrakan_list);
    const kodeKontrakanStr = newUnitList.join(', ') || null;

    let statusSewa = 'Aktif';
    let cleanTglKeluar = null;

    if (cleanTglSelesai) {
      const tglSelesaiDate = new Date(cleanTglSelesai);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (tglSelesaiDate < today) {
        statusSewa = 'Tidak Aktif';
        cleanTglKeluar = cleanTglSelesai;
      }
    }

    if (newUnitList.length === 0) {
      statusSewa = 'Tidak Aktif';
      cleanTglKeluar = oldPenyewa.tgl_keluar_aktual || new Date().toISOString().split('T')[0];
    }

    await db.runAsync(
      'UPDATE tbl_penyewa SET nama_penyewa = ?, no_hp = ?, asal_ktp = ?, tgl_mulai_sewa = ?, tgl_selesai_sewa = ?, kode_kontrakan = ?, status_sewa = ?, tgl_keluar_aktual = ? WHERE id_penyewa = ?',
      [
        nama_penyewa ? String(nama_penyewa).trim() : '',
        no_hp ? String(no_hp).trim() : '',
        cleanAsalKtp,
        tgl_mulai_sewa,
        cleanTglSelesai,
        kodeKontrakanStr,
        statusSewa,
        cleanTglKeluar,
        id
      ]
    );

    // Ambil daftar unit lama
    const oldRows = await db.allAsync(`SELECT kode_kontrakan FROM tbl_penyewa_unit WHERE id_penyewa = ? AND status_sewa = 'Aktif'`, [id]);
    const oldUnitList = oldRows.map(r => r.kode_kontrakan);

    // Unit yang dilepas
    const removedUnits = oldUnitList.filter(u => !newUnitList.includes(u));
    for (const rk of removedUnits) {
      await db.runAsync(`UPDATE tbl_penyewa_unit SET status_sewa = 'Tidak Aktif' WHERE id_penyewa = ? AND kode_kontrakan = ?`, [id, rk]);
      
      const other = await db.getAsync(`SELECT 1 FROM tbl_penyewa_unit WHERE kode_kontrakan = ? AND id_penyewa != ? AND status_sewa = 'Aktif'`, [rk, id]);
      if (!other) {
        await db.runAsync(`
          UPDATE tbl_kontrakan 
          SET status_unit = 'Kosong', tgl_kosong_sejak = CURRENT_DATE 
          WHERE kode_kontrakan = ? AND status_unit != 'Dalam Perbaikan'
        `, [rk]);
      }
    }

    // Unit yang ditambahkan / tetap
    for (const nk of newUnitList) {
      await db.runAsync(`
        INSERT INTO tbl_penyewa_unit (id_penyewa, kode_kontrakan, tgl_mulai_sewa, tgl_selesai_sewa, status_sewa)
        VALUES (?, ?, ?, ?, 'Aktif')
        ON CONFLICT (id_penyewa, kode_kontrakan) DO UPDATE
        SET status_sewa = 'Aktif', tgl_mulai_sewa = EXCLUDED.tgl_mulai_sewa, tgl_selesai_sewa = EXCLUDED.tgl_selesai_sewa
      `, [id, nk, tgl_mulai_sewa, cleanTglSelesai]);

      await db.runAsync(`
        UPDATE tbl_kontrakan 
        SET status_unit = CASE WHEN status_unit = 'Dalam Perbaikan' THEN 'Dalam Perbaikan' ELSE 'Terisi' END,
            tgl_kosong_sejak = NULL
        WHERE kode_kontrakan = ?
      `, [nk]);
    }

    res.json({ message: 'Data penyewa berhasil diperbarui dan disinkronkan' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const deletePenyewa = async (req, res) => {
  try {
    const { id } = req.params;
    const oldRows = await db.allAsync('SELECT kode_kontrakan FROM tbl_penyewa_unit WHERE id_penyewa = ?', [id]);
    
    await db.runAsync('DELETE FROM tbl_penyewa WHERE id_penyewa = ?', [id]);
    await db.runAsync('DELETE FROM tbl_penyewa_unit WHERE id_penyewa = ?', [id]);

    for (const r of oldRows) {
      const otherTenant = await db.getAsync(`
        SELECT id_penyewa FROM tbl_penyewa_unit 
        WHERE kode_kontrakan = ? AND status_sewa = 'Aktif'
        LIMIT 1
      `, [r.kode_kontrakan]);

      if (!otherTenant) {
        await db.runAsync(`
          UPDATE tbl_kontrakan 
          SET status_unit = 'Kosong', tgl_kosong_sejak = CURRENT_DATE 
          WHERE kode_kontrakan = ? AND status_unit != 'Dalam Perbaikan'
        `, [r.kode_kontrakan]);
      }
    }

    res.json({ message: 'Data penyewa berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getAllPenyewa,
  getNextId,
  createPenyewa,
  updatePenyewa,
  deletePenyewa
};
