import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { useState } from 'react'
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native'

import { Banner } from '@/components/Banner'
import { IconButton } from '@/components/IconButton'
import { Screen } from '@/components/Screen'
import { EmptyState, ErrorState, LoadingState } from '@/components/StateView'
import { dataErrorMessage, useT } from '@/lib/i18n'
import { useTheme } from '@/theme/theme'
import { CONTENT_MAX_WIDTH, space } from '@/theme/tokens'

import { TRIP_LIST } from '../trip-routes'
import type { PendingTripClaim } from './trip-claims-model'
import { TripClaimCard } from './TripClaimCard'
import { usePendingTripClaims } from './useTripClaimsQueries'

/**
 * Phiếu xin chuyến còn chờ của công ty (phần đọc của `/phieu-xin-chuyen` trên web): phiếu gửi trước đứng trước. Chỉ xem — duyệt và từ chối
 * là việc của điều phối viên trên web, màn nói rõ. Đọc lại bị lỗi khi đã có danh sách thì giữ danh sách kèm dải lỗi ở đầu.
 */
export function TripClaimsScreen() {
  const { colors } = useTheme()
  const t = useT()
  const router = useRouter()
  const query = usePendingTripClaims()
  const [refreshing, setRefreshing] = useState(false)
  const claims = query.data
  const back = () => (router.canGoBack() ? router.back() : router.replace(TRIP_LIST))

  function handleRefresh() {
    setRefreshing(true)
    void query.refetch().finally(() => setRefreshing(false))
  }

  return (
    <Screen title={t('tripClaims.title')} leading={<IconButton icon={ArrowLeft} tone="sky" label={t('common.back')} onPress={back} />}>
      {claims === undefined ? (
        query.isError ? (
          <ErrorState message={dataErrorMessage(query.error, t)} onRetry={() => void query.refetch()} />
        ) : (
          <LoadingState label={t('tripClaims.loading')} shape="list" fill />
        )
      ) : (
        <FlatList<PendingTripClaim>
          data={claims}
          keyExtractor={(claim) => claim.id}
          renderItem={({ item }) => <TripClaimCard claim={item} />}
          ItemSeparatorComponent={Separator}
          ListHeaderComponent={
            <View style={styles.header}>
              {query.isError ? <Banner tone="danger">{dataErrorMessage(query.error, t)}</Banner> : null}
              {claims.length === 0 ? null : <Banner tone="info">{t('tripClaims.readOnly')}</Banner>}
            </View>
          }
          ListEmptyComponent={<EmptyState title={t('tripClaims.emptyTitle')} description={t('tripClaims.emptyDescription')} />}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
        />
      )}
    </Screen>
  )
}

function Separator() {
  return <View style={styles.separator} />
}

const styles = StyleSheet.create({
  list: { flexGrow: 1, width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center', padding: space[4], paddingBottom: space[8] },
  header: { gap: space[3], paddingBottom: space[3] },
  separator: { height: space[3] },
})
