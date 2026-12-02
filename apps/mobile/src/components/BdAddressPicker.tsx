import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Modal,
  TextInput,
  FlatList,
} from 'react-native';
import {
  getBdDistrictsByDivision,
  getBdDivisions,
  getBdUnionsByUpazila,
  getBdUpazilasByDistrict,
  getBdVillagesByUnion,
} from '../config/bdGeoData';
import { useTheme } from '../context/ThemeContext';

export interface BdAddressValue {
  division: string;
  district: string;
  upazila: string;
  union: string;
  village: string;
}

interface BdAddressPickerProps {
  value: BdAddressValue;
  onChange: (next: BdAddressValue) => void;
  showUnionVillage?: boolean;
  isLight?: boolean;
}

type LevelKey = 'division' | 'district' | 'upazila' | 'union' | 'village';

export const BdAddressPicker: React.FC<BdAddressPickerProps> = ({
  value,
  onChange,
  showUnionVillage = true,
  isLight: isLightProp,
}) => {
  const theme = useTheme();
  const isLight = isLightProp !== undefined ? isLightProp : theme.isLight;
  const [activeLevel, setActiveLevel] = useState<LevelKey | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [customInput, setCustomInput] = useState('');

  const divisions = useMemo(() => getBdDivisions(), []);
  const districts = useMemo(() => getBdDistrictsByDivision(value.division || 'ঢাকা'), [value.division]);
  const upazilas = useMemo(() => getBdUpazilasByDistrict(value.district || districts[0] || 'ঢাকা'), [value.district, districts]);
  const unions = useMemo(
    () => getBdUnionsByUpazila(value.district || districts[0] || 'ঢাকা', value.upazila || upazilas[0] || ''),
    [value.district, value.upazila, districts, upazilas]
  );
  const villages = useMemo(
    () => getBdVillagesByUnion(value.union || unions[0] || ''),
    [value.union, unions]
  );

  const openPicker = (lvl: LevelKey) => {
    setSearchQuery('');
    setCustomInput('');
    setActiveLevel(lvl);
  };

  const handleSelectOption = (item: string) => {
    if (!activeLevel) return;
    if (activeLevel === 'division') {
      const nextDists = getBdDistrictsByDivision(item);
      const d0 = nextDists[0] || '';
      const nextUpzs = getBdUpazilasByDistrict(d0);
      const u0 = nextUpzs[0] || '';
      const nextUnis = getBdUnionsByUpazila(d0, u0);
      const un0 = nextUnis[0] || '';
      const nextVils = getBdVillagesByUnion(un0);
      onChange({
        division: item,
        district: d0,
        upazila: u0,
        union: showUnionVillage ? un0 : '',
        village: showUnionVillage ? (nextVils[0] || '') : '',
      });
    } else if (activeLevel === 'district') {
      const nextUpzs = getBdUpazilasByDistrict(item);
      const u0 = nextUpzs[0] || '';
      const nextUnis = getBdUnionsByUpazila(item, u0);
      const un0 = nextUnis[0] || '';
      const nextVils = getBdVillagesByUnion(un0);
      onChange({
        ...value,
        district: item,
        upazila: u0,
        union: showUnionVillage ? un0 : '',
        village: showUnionVillage ? (nextVils[0] || '') : '',
      });
    } else if (activeLevel === 'upazila') {
      const nextUnis = getBdUnionsByUpazila(value.district, item);
      const un0 = nextUnis[0] || '';
      const nextVils = getBdVillagesByUnion(un0);
      onChange({
        ...value,
        upazila: item,
        union: showUnionVillage ? un0 : '',
        village: showUnionVillage ? (nextVils[0] || '') : '',
      });
    } else if (activeLevel === 'union') {
      const nextVils = getBdVillagesByUnion(item);
      onChange({
        ...value,
        union: item,
        village: nextVils[0] || '',
      });
    } else if (activeLevel === 'village') {
      onChange({
        ...value,
        village: item,
      });
    }
    setActiveLevel(null);
  };

  const activeTitle =
    activeLevel === 'division'
      ? `বিভাগ বাছাই করুন (${divisions.length})`
      : activeLevel === 'district'
      ? `${value.division} বিভাগের জেলা (${districts.length})`
      : activeLevel === 'upazila'
      ? `${value.district} জেলার উপজেলা / থানা (${upazilas.length})`
      : activeLevel === 'union'
      ? `${value.upazila}-এর ইউনিয়ন / ওয়ার্ড (${unions.length})`
      : `${value.union || 'এলাকা'}-এর গ্রাম / মহল্লা (${villages.length})`;

  const rawOptions =
    activeLevel === 'division'
      ? divisions
      : activeLevel === 'district'
      ? districts
      : activeLevel === 'upazila'
      ? upazilas
      : activeLevel === 'union'
      ? unions
      : villages;

  const filteredOptions = rawOptions.filter(
    (opt) => !searchQuery.trim() || opt.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const bgCard = isLight ? '#ffffff' : '#080d1a';
  const borderClr = isLight ? '#cbd5e1' : '#1e293b';
  const textMain = isLight ? '#0f172a' : '#ffffff';
  const textSub = isLight ? '#475569' : '#94a3b8';

  const renderSelectField = (
    lvl: LevelKey,
    label: string,
    val: string,
    placeholder: string,
    count: number
  ) => (
    <View style={{ marginBottom: 8 }}>
      <Text style={[styles.fieldLabel, { color: textSub }]}>
        {label} ({count}টি)
      </Text>
      <TouchableOpacity
        style={[
          styles.selectBox,
          { backgroundColor: bgCard, borderColor: val ? '#10b98188' : borderClr },
        ]}
        onPress={() => openPicker(lvl)}
        activeOpacity={0.75}
      >
        <Text
          style={{
            color: val ? textMain : '#64748b',
            fontSize: 13,
            fontWeight: val ? '800' : '600',
            flex: 1,
          }}
          numberOfLines={1}
        >
          {val || placeholder}
        </Text>
        <Text style={{ color: '#10b981', fontSize: 12, fontWeight: '900' }}>▼</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          {renderSelectField('division', '১. বিভাগ *', value.division, 'বিভাগ বাছুন', divisions.length)}
        </View>
        <View style={{ flex: 1 }}>
          {renderSelectField('district', '২. জেলা *', value.district, 'জেলা বাছুন', districts.length)}
        </View>
      </View>

      {renderSelectField(
        'upazila',
        '৩. উপজেলা / থানা * (জেলা অনুযায়ী অটো লোড)',
        value.upazila,
        `${value.district} জেলার উপজেলা/থানা বাছুন`,
        upazilas.length
      )}

      {showUnionVillage && (
        <>
          {renderSelectField(
            'union',
            '৪. ইউনিয়ন / ওয়ার্ড * (উপজেলা অনুযায়ী অটো লোড)',
            value.union,
            `${value.upazila || 'উপজেলা'}-এর ইউনিয়ন/ওয়ার্ড বাছুন`,
            unions.length
          )}
          {renderSelectField(
            'village',
            '৫. গ্রাম / মহল্লা (ইউনিয়ন অনুযায়ী অটো লোড বা নিজ গ্রাম লিখুন)',
            value.village,
            'গ্রাম বা মহল্লা বাছুন',
            villages.length
          )}
        </>
      )}

      {/* Smooth FlatList Searchable Picker Modal */}
      <Modal
        visible={activeLevel !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveLevel(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { backgroundColor: isLight ? '#ffffff' : '#0f172a' }]}>
            <View style={styles.modalTop}>
              <Text style={[styles.modalTitle, { color: textMain }]} numberOfLines={1}>
                📍 {activeTitle}
              </Text>
              <TouchableOpacity
                onPress={() => setActiveLevel(null)}
                style={styles.modalCloseBtn}
              >
                <Text style={{ color: '#fff', fontWeight: '900', fontSize: 12 }}>✕</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={[
                styles.searchInput,
                { backgroundColor: bgCard, borderColor: borderClr, color: textMain },
              ]}
              placeholder="নাম লিখে খুঁজুন..."
              placeholderTextColor="#64748b"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />

            {(activeLevel === 'village' || activeLevel === 'union') && (
              <View style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}>
                <TextInput
                  style={[
                    styles.searchInput,
                    { flex: 1, marginBottom: 0, backgroundColor: bgCard, borderColor: '#10b98166', color: textMain },
                  ]}
                  placeholder={
                    activeLevel === 'village'
                      ? 'তালিকায় না থাকলে নিজের গ্রামের নাম লিখুন...'
                      : 'অন্য ওয়ার্ড/পৌরসভার নাম লিখুন...'
                  }
                  placeholderTextColor="#64748b"
                  value={customInput}
                  onChangeText={setCustomInput}
                />
                <TouchableOpacity
                  onPress={() => {
                    if (customInput.trim()) handleSelectOption(customInput.trim());
                  }}
                  style={styles.addCustomBtn}
                >
                  <Text style={{ color: '#03150e', fontWeight: '900', fontSize: 11 }}>যুক্ত</Text>
                </TouchableOpacity>
              </View>
            )}

            <FlatList
              data={filteredOptions}
              keyExtractor={(item, idx) => `${activeLevel}-${item}-${idx}`}
              style={{ maxHeight: 380 }}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const currentVal = activeLevel ? value[activeLevel] : '';
                const selected = currentVal === item;
                return (
                  <TouchableOpacity
                    onPress={() => handleSelectOption(item)}
                    style={[
                      styles.optRow,
                      {
                        backgroundColor: selected
                          ? '#05966922'
                          : isLight
                          ? '#f8fafc'
                          : '#080d1a',
                        borderColor: selected ? '#10b981' : borderClr,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: selected ? '#10b981' : textMain,
                        fontSize: 13,
                        fontWeight: selected ? '900' : '700',
                      }}
                    >
                      {selected ? '✓ ' : ''}
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <Text style={{ color: '#64748b', textAlign: 'center', padding: 18, fontSize: 12 }}>
                  কিছু পাওয়া যায়নি — ওপরে নিজের নাম লিখে "যুক্ত" চাপুন।
                </Text>
              }
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  fieldLabel: { fontSize: 10.5, fontWeight: '800', marginBottom: 4 },
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 10,
    gap: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(2,6,23,0.82)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    borderTopWidth: 1.5,
    borderColor: '#10b98155',
    maxHeight: '82%',
  },
  modalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  modalTitle: { fontSize: 14, fontWeight: '900', flex: 1 },
  modalCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    marginBottom: 8,
  },
  addCustomBtn: {
    backgroundColor: '#10b981',
    borderRadius: 11,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optRow: {
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
    marginBottom: 6,
  },
});
