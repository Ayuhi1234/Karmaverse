import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, NativeSyntheticEvent, NativeScrollEvent, LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Testimonial } from '../../data/testimonials';

const GAP = 16;
const AVATAR = [
  { bg: '#dcfce7', fg: '#15803d' },
  { bg: '#dbeafe', fg: '#1d4ed8' },
  { bg: '#fef3c7', fg: '#b45309' },
  { bg: '#ede9fe', fg: '#6d28d9' },
];

function QuoteMark({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Path d="M9.5 6C6.5 7.3 5 9.6 5 13v5h5.5v-5.5H8c0-1.9.9-3.2 2.6-4L9.5 6zm9 0c-3 1.3-4.5 3.6-4.5 7v5h5.5v-5.5H17c0-1.9.9-3.2 2.6-4L18.5 6z" fill="#16a34a" />
    </Svg>
  );
}

export function Testimonials({ items, isMobile }: { items: Testimonial[]; isMobile: boolean }) {
  const scroller = useRef<ScrollView>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);

  if (!items.length) return null;

  const perView = isMobile ? 1 : Math.min(3, items.length);
  // Room for the card shadow; on laptops it is kept below the 16px gap so the card before stays hidden.
  const pad = isMobile ? 20 : 12;
  const cardW = isMobile
    ? Math.min(300, Math.max(240, width - pad * 2 - 40))
    : Math.max(0, (width - GAP * (perView - 1)) / perView);
  const step = cardW + GAP;
  const stops = Math.max(1, items.length - perView + 1);

  const go = (i: number) => {
    const next = Math.max(0, Math.min(stops - 1, i));
    setIndex(next);
    scroller.current?.scrollTo({ x: next * step, animated: true });
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!step) return;
    const i = Math.round(e.nativeEvent.contentOffset.x / step);
    if (i !== index) setIndex(Math.max(0, Math.min(stops - 1, i)));
  };

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View style={s.section}>
      <View style={[s.container, isMobile && { paddingHorizontal: 0 }]}>
        <View style={[s.head, isMobile && { paddingHorizontal: 20 }]}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={s.label}>WHAT OUR USERS SAY</Text>
            <Text style={[s.title, isMobile && s.titleMobile]}>Loved by people who recycle with us</Text>
            <Text style={[s.intro, isMobile && { fontSize: 15, lineHeight: 24 }]}>Real feedback from people using KarmaVerse.</Text>
          </View>
          {!isMobile && stops > 1 && (
            <View style={s.arrows}>
              <TouchableOpacity
                onPress={() => go(index - 1)}
                disabled={index === 0}
                accessibilityRole="button"
                accessibilityLabel="Previous testimonials"
                activeOpacity={0.85}
                style={[s.arrow, s.arrowGhost, index === 0 && s.arrowOff]}
              >
                <ChevronLeft size={18} color="#16a34a" strokeWidth={2.5} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => go(index + 1)}
                disabled={index === stops - 1}
                accessibilityRole="button"
                accessibilityLabel="Next testimonials"
                activeOpacity={0.85}
                style={[s.arrow, s.arrowSolid, index === stops - 1 && s.arrowOff]}
              >
                <ChevronRight size={18} color="#ffffff" strokeWidth={2.5} />
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View onLayout={onLayout} style={{ marginTop: isMobile ? 28 : 36 }}>
          {width > 0 && (
            <ScrollView
              ref={scroller}
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={step}
              snapToAlignment="start"
              decelerationRate="fast"
              onScroll={onScroll}
              scrollEventThrottle={32}
              contentContainerStyle={{ paddingHorizontal: pad, paddingVertical: 12, gap: isMobile ? 12 : GAP }}
              style={isMobile ? { marginVertical: -12 } : { margin: -12 }}
            >
              {items.map((t, i) => {
                const c = AVATAR[i % AVATAR.length];
                return (
                  <View key={t.id} style={[s.card, { width: cardW }, isMobile && { padding: 22, gap: 16 }]} accessibilityRole={'figure' as any}>
                    <QuoteMark size={isMobile ? 28 : 32} />
                    <Text style={s.quote}>{t.text}</Text>
                    <View style={s.who}>
                      <View style={[s.avatar, { backgroundColor: c.bg }]} aria-hidden>
                        <Text style={[s.avatarText, { color: c.fg }]}>{t.name.trim().charAt(0).toUpperCase()}</Text>
                      </View>
                      <Text style={s.name} numberOfLines={1}>{t.name}</Text>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>

        {stops > 1 && (
          <View style={s.dots} accessibilityLabel={`Testimonial ${index + 1} of ${stops}`}>
            {Array.from({ length: stops }).map((_, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => go(i)}
                accessibilityRole="button"
                accessibilityLabel={`Show testimonial ${i + 1}`}
                hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }}
              >
                <View style={[s.dot, i === index && s.dotOn]} />
              </TouchableOpacity>
            ))}
          </View>
        )}
        {isMobile && stops > 1 && <Text style={s.swipe}>Swipe to see more</Text>}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  section: { paddingVertical: 60, backgroundColor: '#f0fdf4' },
  container: { maxWidth: 1100, width: '100%', alignSelf: 'center', paddingHorizontal: 32 },
  head: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24 },
  label: { fontSize: 12, fontWeight: '900', color: '#15803d', letterSpacing: 2, marginBottom: 10 },
  title: { fontSize: 36, fontWeight: '900', color: '#0f172a', letterSpacing: -1, lineHeight: 44, marginBottom: 16 },
  titleMobile: { fontSize: 28, lineHeight: 34, letterSpacing: -0.6, marginBottom: 12 },
  intro: { fontSize: 16, color: '#475569', fontWeight: '500', lineHeight: 26, maxWidth: 680 },
  arrows: { flexDirection: 'row', gap: 10 },
  arrow: { width: 44, height: 44, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  arrowGhost: { backgroundColor: '#ffffff', borderColor: '#bbf7d0' },
  arrowSolid: { backgroundColor: '#16a34a', borderColor: '#16a34a' },
  arrowOff: { opacity: 0.4 },
  card: {
    backgroundColor: '#ffffff', borderRadius: 18, padding: 26, gap: 18, borderWidth: 1, borderColor: '#e2e8f0',
    shadowColor: '#0f172a', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.06, shadowRadius: 18, elevation: 3,
  },
  quote: { flex: 1, fontSize: 15, lineHeight: 24, fontWeight: '500', color: '#334155' },
  who: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 16 },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 15, fontWeight: '900' },
  name: { flex: 1, fontSize: 16, fontWeight: '800', color: '#0f172a' },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 28 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#bbf7d0' },
  dotOn: { width: 24, backgroundColor: '#16a34a' },
  swipe: { marginTop: 12, textAlign: 'center', fontSize: 13, fontWeight: '600', color: '#64748b' },
});
