import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, StatusBar } from 'react-native';

interface DisguiseCalculatorLockProps {
  secretPin: string;
  onUnlock: () => void;
}

// 100% Real Working Calculator Disguise (Type secret PIN + '=' to unlock app!)
export const DisguiseCalculatorLock: React.FC<DisguiseCalculatorLockProps> = ({
  secretPin,
  onUnlock,
}) => {
  const [display, setDisplay] = useState('0');
  const [prevVal, setPrevVal] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [typedSequence, setTypedSequence] = useState('');

  const handleDigit = (d: string) => {
    const nextSeq = (typedSequence + d).slice(-8);
    setTypedSequence(nextSeq);
    if (display === '0' || display === 'Error') {
      setDisplay(d);
    } else {
      setDisplay(display + d);
    }
  };

  const handleOp = (nextOp: string) => {
    setTypedSequence('');
    setPrevVal(parseFloat(display) || 0);
    setOp(nextOp);
    setDisplay('0');
  };

  const handleClear = () => {
    setDisplay('0');
    setPrevVal(null);
    setOp(null);
    setTypedSequence('');
  };

  const handleEquals = () => {
    // Secret unlock check (default: 1971=)
    const cleanPin = (secretPin || '1971').trim();
    if (display.trim() === cleanPin || typedSequence.endsWith(cleanPin)) {
      handleClear();
      onUnlock();
      return;
    }

    if (prevVal === null || !op) return;
    const cur = parseFloat(display) || 0;
    let res = cur;
    if (op === '+') res = prevVal + cur;
    else if (op === '-') res = prevVal - cur;
    else if (op === '×') res = prevVal * cur;
    else if (op === '÷') res = cur === 0 ? NaN : prevVal / cur;

    setDisplay(Number.isNaN(res) ? 'Error' : String(Number(res.toFixed(6))));
    setPrevVal(null);
    setOp(null);
    setTypedSequence('');
  };

  const rows = [
    ['C', '⌫', '%', '÷'],
    ['7', '8', '9', '×'],
    ['4', '5', '6', '-'],
    ['1', '2', '3', '+'],
    ['0', '.', '='],
  ];

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />
      <View style={styles.topBar}>
        <Text style={styles.calcTitle}>Calculator</Text>
      </View>

      <View style={styles.displayBox}>
        <Text style={styles.subExpr}>
          {prevVal !== null && op ? `${prevVal} ${op}` : ''}
        </Text>
        <Text style={styles.displayText} numberOfLines={1} adjustsFontSizeToFit>
          {display}
        </Text>
      </View>

      <View style={styles.pad}>
        {rows.map((row, rIdx) => (
          <View key={rIdx} style={styles.row}>
            {row.map((btn) => {
              const isOp = ['÷', '×', '-', '+', '='].includes(btn);
              const isAction = ['C', '⌫', '%'].includes(btn);
              const isZero = btn === '0';
              return (
                <TouchableOpacity
                  key={btn}
                  style={[
                    styles.key,
                    isZero && { flex: 2.15 },
                    isOp && styles.keyOp,
                    isAction && styles.keyAction,
                  ]}
                  onPress={() => {
                    if (btn === 'C') handleClear();
                    else if (btn === '⌫') setDisplay(display.length > 1 ? display.slice(0, -1) : '0');
                    else if (btn === '%') setDisplay(String((parseFloat(display) || 0) / 100));
                    else if (['+', '-', '×', '÷'].includes(btn)) handleOp(btn);
                    else if (btn === '=') handleEquals();
                    else handleDigit(btn);
                  }}
                >
                  <Text
                    style={[
                      styles.keyText,
                      isAction && { color: '#111827' },
                      isOp && { color: '#ffffff' },
                    ]}
                  >
                    {btn}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000', justifyContent: 'space-between' },
  topBar: { paddingHorizontal: 20, paddingTop: 14 },
  calcTitle: { color: '#6b7280', fontSize: 14, fontWeight: '600' },
  displayBox: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  subExpr: { color: '#9ca3af', fontSize: 20, marginBottom: 4 },
  displayText: { color: '#ffffff', fontSize: 64, fontWeight: '300' },
  pad: { paddingHorizontal: 14, paddingBottom: 24, gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  key: {
    flex: 1,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#262626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyAction: { backgroundColor: '#a3a3a3' },
  keyOp: { backgroundColor: '#f59e0b' },
  keyText: { color: '#ffffff', fontSize: 28, fontWeight: '500' },
});
