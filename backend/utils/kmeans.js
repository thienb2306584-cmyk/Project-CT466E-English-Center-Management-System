/**
 * Thuật toán K-means phân nhóm chất lượng giảng viên (UC11):
 * - Chuẩn hóa Min-Max về [0, 1] cho 3 chỉ số: DiemDanhGiaTB, TyLeChuyenCan, TyLeHoanThanh
 * - Khởi tạo tâm cụm ổn định theo phân vị tổng điểm
 * - Lặp gán cụm & cập nhật tâm cụm đến khi hội tụ
 * - Sắp xếp các tâm cụm theo tổng điểm giảm dần để gán nhãn:
 *   Cao nhất -> 'HIEU_QUA_CAO', Giữa -> 'DAT_CHUAN', Thấp nhất -> 'CAN_CAI_THIEN'
 */

function minMaxNormalize(values) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max === min) {
    return values.map(() => 0.5);
  }
  return values.map((v) => (v - min) / (max - min));
}

function euclideanDistanceSq(a, b) {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
}

function runInstructorKMeans(items, k = 3) {
  if (!items || items.length < k) {
    throw new Error(`Không đủ mẫu dữ liệu giảng viên (cần tối thiểu ${k} giảng viên) để phân cụm`);
  }

  const ratings = items.map((i) => Number(i.DiemDanhGiaTB));
  const attendances = items.map((i) => Number(i.TyLeChuyenCan));
  const completions = items.map((i) => Number(i.TyLeHoanThanh));

  const normR = minMaxNormalize(ratings);
  const normA = minMaxNormalize(attendances);
  const normC = minMaxNormalize(completions);

  const points = items.map((item, idx) => ({
    item,
    vec: [normR[idx], normA[idx], normC[idx]],
    rawScore: normR[idx] + normA[idx] + normC[idx],
  }));

  // Khởi tạo tâm cụm theo phân vị từ cao đến thấp để kết quả ổn định và tránh cụm rỗng
  const sortedByScore = [...points].sort((a, b) => b.rawScore - a.rawScore);
  let centroids = [];
  for (let c = 0; c < k; c++) {
    const pos = k === 1 ? 0 : Math.round((c * (sortedByScore.length - 1)) / (k - 1));
    centroids.push([...sortedByScore[pos].vec]);
  }

  let assignments = new Array(points.length).fill(0);

  for (let iter = 0; iter < 100; iter++) {
    let changed = false;
    const newAssignments = points.map((p) => {
      let bestCluster = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const d = euclideanDistanceSq(p.vec, centroids[c]);
        if (d < bestDist) {
          bestDist = d;
          bestCluster = c;
        }
      }
      return bestCluster;
    });

    for (let i = 0; i < points.length; i++) {
      if (newAssignments[i] !== assignments[i]) {
        changed = true;
        break;
      }
    }
    assignments = newAssignments;

    // Cập nhật tâm cụm
    const newCentroids = Array.from({ length: k }, () => [0, 0, 0]);
    const counts = new Array(k).fill(0);
    for (let i = 0; i < points.length; i++) {
      const c = assignments[i];
      counts[c] += 1;
      newCentroids[c][0] += points[i].vec[0];
      newCentroids[c][1] += points[i].vec[1];
      newCentroids[c][2] += points[i].vec[2];
    }

    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        newCentroids[c] = newCentroids[c].map((v) => v / counts[c]);
      } else {
        newCentroids[c] = [...centroids[c]];
      }
    }

    centroids = newCentroids;
    if (!changed) break;
  }

  // Sắp xếp tâm cụm theo tổng điểm chuẩn hóa giảm dần để gán nhãn cố định
  const clusterMeta = centroids.map((vec, idx) => ({
    idx,
    total: vec[0] + vec[1] + vec[2],
    centroid: vec,
  }));
  clusterMeta.sort((a, b) => b.total - a.total);

  const labelByCluster = {};
  clusterMeta.forEach((cm, rank) => {
    if (rank === 0) {
      labelByCluster[cm.idx] = 'HIEU_QUA_CAO';
    } else if (rank === clusterMeta.length - 1) {
      labelByCluster[cm.idx] = 'CAN_CAI_THIEN';
    } else {
      labelByCluster[cm.idx] = 'DAT_CHUAN';
    }
  });

  return points.map((p, i) => ({
    ...p.item,
    Normalized: {
      DiemDanhGiaTB: Math.round(p.vec[0] * 1000) / 1000,
      TyLeChuyenCan: Math.round(p.vec[1] * 1000) / 1000,
      TyLeHoanThanh: Math.round(p.vec[2] * 1000) / 1000,
    },
    CumSo: assignments[i] + 1,
    KetQua: labelByCluster[assignments[i]],
  }));
}

module.exports = { runInstructorKMeans };
