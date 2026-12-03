import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

interface PaginationControlsProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  itemLabelBn?: string;
}

export const PaginationControls: React.FC<PaginationControlsProps> = ({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  itemLabelBn = 'টি'
}) => {
  const { isLight } = useTheme();
  const isDark = !isLight;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.max(1, Math.min(totalPages, currentPage));

  if (totalItems <= pageSize) {
    if (totalItems === 0) return null;
    return (
      <View
        style={[
          styles.compactBar,
          {
            backgroundColor: isDark ? 'rgba(15, 23, 42, 0.7)' : '#f8fafc',
            borderColor: isDark ? '#1e293b' : '#cbd5e1'
          }
        ]}
      >
        <Text style={[styles.infoText, { color: isDark ? '#94a3b8' : '#475569' }]}>
          মোট {totalItems} {itemLabelBn} দেখানো হচ্ছে (পৃষ্ঠা ১ / ১)
        </Text>
      </View>
    );
  }

  const startIdx = (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? '#0f172a' : '#ffffff',
          borderColor: isDark ? '#1e293b' : '#cbd5e1'
        }
      ]}
    >
      <Text style={[styles.infoText, { color: isDark ? '#cbd5e1' : '#334155' }]}>
        দেখানো হচ্ছে <Text style={styles.bold}>{startIdx}–{endIdx}</Text> / মোট{' '}
        <Text style={[styles.bold, { color: '#10b981' }]}>{totalItems}</Text> {itemLabelBn}
      </Text>

      <View style={styles.btnRow}>
        <TouchableOpacity
          disabled={safePage <= 1}
          onPress={() => onPageChange(safePage - 1)}
          style={[
            styles.btn,
            {
              backgroundColor: isDark ? '#1e293b' : '#f1f5f9',
              borderColor: isDark ? '#334155' : '#cbd5e1',
              opacity: safePage <= 1 ? 0.4 : 1
            }
          ]}
        >
          <Text style={[styles.btnText, { color: isDark ? '#e2e8f0' : '#0f172a' }]}>◀ পূর্ববর্তী</Text>
        </TouchableOpacity>

        <View style={[styles.pagePill, { backgroundColor: '#059669' }]}>
          <Text style={styles.pagePillText}>
            {safePage} / {totalPages}
          </Text>
        </View>

        <TouchableOpacity
          disabled={safePage >= totalPages}
          onPress={() => onPageChange(safePage + 1)}
          style={[
            styles.btn,
            {
              backgroundColor: isDark ? '#1e293b' : '#f1f5f9',
              borderColor: isDark ? '#334155' : '#cbd5e1',
              opacity: safePage >= totalPages ? 0.4 : 1
            }
          ]}
        >
          <Text style={[styles.btnText, { color: isDark ? '#e2e8f0' : '#0f172a' }]}>পরবর্তী ▶</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  compactBar: {
    marginTop: 8,
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center'
  },
  container: {
    marginTop: 10,
    marginBottom: 14,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    alignItems: 'center'
  },
  infoText: {
    fontSize: 12,
    fontWeight: '600'
  },
  bold: {
    fontWeight: '800'
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    gap: 8
  },
  btn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center'
  },
  btnText: {
    fontSize: 12,
    fontWeight: '800'
  },
  pagePill: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 10
  },
  pagePillText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900'
  }
});
