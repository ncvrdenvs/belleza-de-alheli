'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ShoppingBag, Users, AreaChart, BarChart, MoreVertical, TicketPercent } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { formatCurrency } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useFirestore, type WithId, useUser } from '@/firebase';
import { collection, query, where, Timestamp, getDocs, collectionGroup } from 'firebase/firestore';
import type { ProductData, Order, OrderItem, Promotion } from '@/types';
import { useState, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Empty } from '@/components/ui/empty';
import { useRouter } from 'next/navigation';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase';

const KpiCard = ({ title, value, change, icon: Icon, color, isLoading, trend }: { title: string; value: string; change: string; icon: React.ElementType; color: string; isLoading?: boolean; trend?: 'up' | 'down' | 'neutral' }) => {
    const trendColor = trend === 'up' ? 'text-green-500' : trend === 'down' ? 'text-red-500' : 'text-muted-foreground';
    
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <Icon className={`h-4 w-4 ${color}`} />
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <>
                        <Skeleton className="h-7 w-1/2" />
                        <Skeleton className="h-4 w-3/4 mt-1" />
                    </>
                ) : (
                    <>
                        <div className="text-2xl font-bold">{value}</div>
                        <p className={`text-xs ${trendColor}`}>{change}</p>
                    </>
                )}
            </CardContent>
        </Card>
    )
}

export default function AdminDashboardPage() {
    const firestore = useFirestore();
    const router = useRouter();
    const { user } = useUser();
    
    const [isLoading, setIsLoading] = useState(true);
    const [stats, setStats] = useState({
        weeklySales: 0,
        weeklySalesChange: 0,
        newClients: 0,
        newClientsChange: 0,
        orderCount: 0,
        orderCountChange: 0,
    });
    const [bestSellingProducts, setBestSellingProducts] = useState<{ product: WithId<ProductData>, sales: number }[]>([]);
    const [activePromotions, setActivePromotions] = useState<WithId<Promotion>[]>([]);

    useEffect(() => {
        if (!firestore || !user) return;

        const fetchData = async () => {
            setIsLoading(true);
            const now = new Date();
            const sevenDaysAgoTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            const fourteenDaysAgoTime = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
            
            const sevenDaysAgoTimestamp = Timestamp.fromDate(sevenDaysAgoTime);
            const fourteenDaysAgoTimestamp = Timestamp.fromDate(fourteenDaysAgoTime);

            // Fetch broader range of users to calculate previous week stats locally
            const recentUsersQuery = query(collection(firestore, 'users'), where('createdAt', '>=', fourteenDaysAgoTimestamp));
            const activePromotionsQuery = query(collection(firestore, 'promotions'), where('status', '==', 'active'));
            const allProductsQuery = query(collection(firestore, 'products'));
            
            // We fetch all orders to support total history analysis if needed, but primarily for the last 2 weeks logic
            const allOrdersQuery = query(collectionGroup(firestore, 'orders'));

            const allOrdersPromise = getDocs(allOrdersQuery).catch(err => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'orders', operation: 'list' }));
                throw err;
            });
            const recentUsersPromise = getDocs(recentUsersQuery).catch(err => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'users', operation: 'list' }));
                throw err;
            });
            const activePromotionsPromise = getDocs(activePromotionsQuery).catch(err => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'promotions', operation: 'list' }));
                throw err;
            });
            const allProductsPromise = getDocs(allProductsQuery).catch(err => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'products', operation: 'list' }));
                throw err;
            });

            try {
                 const [
                    allOrdersSnap,
                    recentUsersSnap, 
                    activePromotionsSnap,
                    allProductsSnap
                ] = await Promise.all([
                    allOrdersPromise,
                    recentUsersPromise,
                    activePromotionsPromise,
                    allProductsPromise,
                ]);

                // --- Calculate Order & Sales Stats ---
                const allOrdersRaw = allOrdersSnap.docs.map(doc => doc.data() as Order);
                
                 // FILTER: Only count Paid orders (ignores 'pendiente' created at checkout start)
                const validStatuses = ['pagado', 'preparando', 'enviado', 'entregado', 'completado'];
                const allOrders = allOrdersRaw.filter(order => order.status && validStatuses.includes(order.status.toLowerCase()));
                
                // FILTER: Strict Allow List (Only Real Sales)
                const isValidOrder = (order: Order) => {
                    const validStatuses = ['pagado', 'preparando', 'enviado', 'entregado'];
                    const status = order.status?.toLowerCase().trim();
                    return validStatuses.includes(status);
                };

                const currentWeekOrders = allOrders.filter(order => order.date >= sevenDaysAgoTimestamp && isValidOrder(order));
                const currentWeekSales = currentWeekOrders.reduce((sum, order) => sum + order.total, 0);
                const previousWeekOrders = allOrders.filter(order => 
                    order.date >= fourteenDaysAgoTimestamp && order.date < sevenDaysAgoTimestamp && isValidOrder(order)
                );
                const previousWeekSales = previousWeekOrders.reduce((sum, order) => sum + order.total, 0);
                const calculateChange = (current: number, previous: number) => {
                    if (previous === 0) return current > 0 ? 100 : 0;
                    return ((current - previous) / previous) * 100;
                };

                const salesChange = calculateChange(currentWeekSales, previousWeekSales);
                const ordersChange = calculateChange(currentWeekOrders.length, previousWeekOrders.length);
                const currentWeekUsers = recentUsersSnap.docs.filter(doc => doc.data().createdAt >= sevenDaysAgoTimestamp).length;
                const previousWeekUsers = recentUsersSnap.docs.filter(doc => {
                    const createdAt = doc.data().createdAt;
                    return createdAt >= fourteenDaysAgoTimestamp && createdAt < sevenDaysAgoTimestamp;
                }).length;
                
                const usersChange = calculateChange(currentWeekUsers, previousWeekUsers);

                setStats({
                    weeklySales: currentWeekSales,
                    weeklySalesChange: salesChange,
                    newClients: currentWeekUsers,
                    newClientsChange: usersChange,
                    orderCount: currentWeekOrders.length,
                    orderCountChange: ordersChange,
                });

                const promos = activePromotionsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as WithId<Promotion>));
                setActivePromotions(promos);
                
                const products = allProductsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as WithId<ProductData>));
                const productSales = new Map<string, { product: WithId<ProductData> | undefined, sales: number }>();
                
                allOrders.forEach(order => {
                    if (order.items && Array.isArray(order.items)) {
                        order.items.forEach(item => {
                            // Use distinct product ID accumulation
                             const idToUse = item.productId || (item as any).id; // Fallback if type mismatch
                            if (idToUse) {
                                const productInfo = products.find(p => p.id === idToUse);
                                if (productInfo) {
                                    const currentSales = productSales.get(idToUse) || { product: productInfo, sales: 0 };
                                    productSales.set(idToUse, { ...currentSales, sales: currentSales.sales + item.quantity });
                                }
                            }
                        });
                    }
                });

                const topSelling = Array.from(productSales.values())
                    .sort((a, b) => b.sales - a.sales)
                    .slice(0, 5)
                    .map(item => ({ product: item.product!, sales: item.sales }));

                setBestSellingProducts(topSelling);

            } catch (error) {
                console.error("A permission error was caught and emitted during dashboard data fetch:", error);
            } finally {
                 setIsLoading(false);
            }
        };

        fetchData();
    }, [firestore, user]);

    const formatChange = (change: number) => {
        const prefix = change > 0 ? '+' : '';
        return `${prefix}${change.toFixed(1)}% vs la semana pasada`;
    };

    const getTrend = (change: number) => {
        if (change > 0) return 'up';
        if (change < 0) return 'down';
        return 'neutral';
    };

  return (
    <>
        <div className="flex items-center gap-4">
            <h1 className="font-semibold text-lg md:text-2xl">Resumen General</h1>
        </div>
        
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <KpiCard 
                title="Ventas Semanales" 
                value={formatCurrency(stats.weeklySales)} 
                change={formatChange(stats.weeklySalesChange)} 
                trend={getTrend(stats.weeklySalesChange)}
                icon={AreaChart} 
                color="text-green-500" 
                isLoading={isLoading} 
            />
            <KpiCard 
                title="Nuevos Clientes (Semanal)" 
                value={String(stats.newClients)} 
                change={formatChange(stats.newClientsChange)} 
                trend={getTrend(stats.newClientsChange)}
                icon={Users} 
                color="text-blue-500" 
                isLoading={isLoading} 
            />
            <KpiCard 
                title="Pedidos Semanales" 
                value={String(stats.orderCount)} 
                change={formatChange(stats.orderCountChange)} 
                trend={getTrend(stats.orderCountChange)}
                icon={ShoppingBag} 
                color="text-yellow-500" 
                isLoading={isLoading} 
            />
            <KpiCard title="Tasa de Conversión" value="3.2%" change="+0% vs la semana pasada" icon={BarChart} color="text-indigo-500" />
        </div>
      
        <div className="grid grid-cols-1 gap-6">
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
           <Card>
            <CardHeader>
                <CardTitle>Productos Más Vendidos</CardTitle>
                <CardDescription>Top 5 productos con más unidades vendidas.</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                     <div className="space-y-4">
                        {Array.from({length: 5}).map((_, i) => (
                            <Skeleton key={i} className="h-16 w-full" />
                        ))}
                     </div>
                ) : bestSellingProducts.length > 0 ? (
                    <div className="space-y-4">
                        {bestSellingProducts.map(({ product, sales }) => (
                            <div key={product.id} className="flex items-center gap-4">
                                <div className="relative h-12 w-12 overflow-hidden rounded-md border">
                                    {product.imagePreview ? (
                                        <Image 
                                            src={product.imagePreview} 
                                            alt={product.name} 
                                            fill 
                                            className="object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-muted">
                                            <ShoppingBag className="h-6 w-6 text-muted-foreground" />
                                        </div>
                                    )}
                                </div>
                                <div className="flex-1 space-y-1">
                                    <p className="font-medium leading-none">{product.name}</p>
                                    <p className="text-xs text-muted-foreground">{product.brandName || 'Sin marca'}</p>
                                </div>
                                <div className="font-medium">
                                    {sales} {sales === 1 ? 'unidad' : 'unidades'}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <Empty title="No hay datos de ventas" description="Aún no se han registrado ventas de productos." />
                )}
            </CardContent>
        </Card>
        </div>
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
                <CardTitle>Promociones Activas</CardTitle>
                <CardDescription>Cupones actualmente disponibles.</CardDescription>
            </CardHeader>
            <CardContent>
                 {isLoading ? (
                    <div className="space-y-4">
                       {Array.from({length: 3}).map((_, i) => (
                           <Skeleton key={i} className="h-10 w-full" />
                       ))}
                    </div>
                ) : activePromotions && activePromotions.length > 0 ? (
                    <div className="space-y-4">
                        {activePromotions.slice(0, 5).map(promo => (
                            <div key={promo.id} className="flex items-center justify-between text-sm">
                                <div>
                                    <p className="font-medium flex items-center gap-2">
                                        <TicketPercent className="h-4 w-4 text-primary" />
                                        {promo.code}
                                    </p>
                                    <p className="text-xs text-muted-foreground">{promo.name}</p>
                                </div>
                                <Badge variant="secondary">
                                    {promo.discountType === 'percentage'
                                        ? `${promo.discountValue}% OFF`
                                        : `${formatCurrency(promo.discountValue)} OFF`
                                    }
                                </Badge>
                            </div>
                        ))}
                    </div>
                ) : (
                     <Empty title="No hay promociones" description="No tienes promociones activas en este momento." />
                )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
