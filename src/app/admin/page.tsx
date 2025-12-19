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
import { collection, query, where, Timestamp, getDocs, collectionGroup, limit } from 'firebase/firestore';
import type { ProductData, Order, OrderItem, Promotion } from '@/types';
import { useState, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Empty } from '@/components/ui/empty';
import { useRouter } from 'next/navigation';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase';

const KpiCard = ({ title, value, change, icon: Icon, color, isLoading }: { title: string; value: string; change: string; icon: React.ElementType; color: string; isLoading?: boolean; }) => (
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
                    <p className="text-xs text-muted-foreground">{change}</p>
                </>
            )}
        </CardContent>
    </Card>
)

export default function AdminDashboardPage() {
    const firestore = useFirestore();
    const router = useRouter();
    const { user } = useUser();
    
    const [isLoading, setIsLoading] = useState(true);
    const [stats, setStats] = useState({
        weeklySales: 0,
        newClients: 0,
        orderCount: 0,
    });
    const [bestSellingProducts, setBestSellingProducts] = useState<{ product: WithId<ProductData>, sales: number }[]>([]);
    const [activePromotions, setActivePromotions] = useState<WithId<Promotion>[]>([]);

    useEffect(() => {
        if (!firestore || !user) return;

        const fetchData = async () => {
            setIsLoading(true);
            const sevenDaysAgoTime = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            const sevenDaysAgoTimestamp = Timestamp.fromDate(sevenDaysAgoTime);
            const thirtyDaysAgoTime = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
            const thirtyDaysAgoTimestamp = Timestamp.fromDate(thirtyDaysAgoTime);

            const recentUsersQuery = query(collection(firestore, 'users'), where('createdAt', '>=', sevenDaysAgoTimestamp));
            const activePromotionsQuery = query(collection(firestore, 'promotions'), where('status', '==', 'active'));
            const allProductsQuery = query(collection(firestore, 'products'));
            const allOrdersQuery = query(collectionGroup(firestore, 'orders'), limit(500));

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

                const recentOrders = allOrdersSnap.docs
                    .map(doc => doc.data() as Order)
                    .filter(order => order.date >= sevenDaysAgoTimestamp);
                
                const weeklySales = recentOrders.reduce((sum, order) => sum + order.total, 0);
                
                setStats({
                    weeklySales: weeklySales,
                    newClients: recentUsersSnap.size,
                    orderCount: recentOrders.length  // Pedidos de los últimos 7 días
                });

                const promos = activePromotionsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as WithId<Promotion>));
                setActivePromotions(promos);
                
                const products = allProductsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as WithId<ProductData>));
                const productSales = new Map<string, { product: WithId<ProductData> | undefined, sales: number }>();
                
                const validStatuses = [
                    'pagado', 'preparando', 'enviado', 'entregado',
                    'Pagado', 'Preparando', 'Enviado', 'Entregado',
                    'Delivered', 'Processing', 'Shipped', 'Paid'
                ];
                
                const orderPromises = allOrdersSnap.docs.map(async (orderDoc) => {
                    const order = orderDoc.data() as Order;
                    
                    // Filtrar solo pedidos del último mes
                    if (order.date < thirtyDaysAgoTimestamp) return;
                    
                    if (!validStatuses.includes(order.status)) return;
                    
                    let items = order.items;
                    
                    if (!items || !Array.isArray(items) || items.length === 0) {
                        try {
                            const itemsSnap = await getDocs(collection(orderDoc.ref, 'items'));
                            items = itemsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as unknown as OrderItem));
                        } catch (err) {
                            console.warn('No se pudieron cargar items de subcolección para orden:', orderDoc.id);
                            return;
                        }
                    }
                    
                    if (items && Array.isArray(items)) {
                        items.forEach(item => {
                            if (item.productId) {
                                const productInfo = products.find(p => p.id === item.productId);
                                if (productInfo) {
                                    const currentSales = productSales.get(item.productId) || { product: productInfo, sales: 0 };
                                    productSales.set(item.productId, { ...currentSales, sales: currentSales.sales + item.quantity });
                                }
                            }
                        });
                    }
                });
                
                await Promise.all(orderPromises);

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


  return (
    <div className="space-y-4 sm:space-y-6">
        <div className="hidden md:flex items-center gap-4">
            <h1 className="font-semibold text-xl sm:text-2xl lg:text-3xl">Resumen General</h1>
        </div>
        
        <div className="grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <KpiCard title="Ventas Semanales" value={formatCurrency(stats.weeklySales)} change="+25% vs semana pasada" icon={AreaChart} color="text-green-500" isLoading={isLoading} />
            <KpiCard title="Nuevos Clientes" value={String(stats.newClients)} change="+5% vs semana pasada" icon={Users} color="text-blue-500" isLoading={isLoading} />
            <KpiCard title="Pedidos" value={String(stats.orderCount)} change="Últimos 7 días" icon={ShoppingBag} color="text-yellow-500" isLoading={isLoading} />
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
           <Card>
            <CardHeader>
                <CardTitle>Productos Más Vendidos</CardTitle>
                <CardDescription>Top 5 productos con más unidades vendidas en el último mes.</CardDescription>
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
    </div>
  );
}
