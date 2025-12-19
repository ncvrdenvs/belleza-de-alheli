'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ShoppingBag, Users, AreaChart, BarChart, MoreVertical, Star, Home, Package, TicketPercent } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { formatCurrency } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useFirestore, type WithId, FirestorePermissionError, useUser } from '@/firebase';
import { collection, query, orderBy, limit, where, Timestamp, getDoc, doc, collectionGroup, getDocs } from 'firebase/firestore';
import type { ProductData, Order, Client, OrderItem, Promotion } from '@/types';
import { useMemo, useState, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Empty } from '@/components/ui/empty';
import { useRouter } from 'next/navigation';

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
    const { user, isUserLoading: isAuthLoading } = useUser();
    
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
            try {
                const sevenDaysAgoTime = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
                const sevenDaysAgoTimestamp = Timestamp.fromDate(sevenDaysAgoTime);

                // Queries
                const recentUsersQuery = query(collection(firestore, 'users'), where('createdAt', '>=', sevenDaysAgoTimestamp));
                const activePromotionsQuery = query(collection(firestore, 'promotions'), where('status', '==', 'active'));
                const allOrderItemsQuery = query(collectionGroup(firestore, 'items'));
                const allProductsQuery = query(collection(firestore, 'products'));
                const allOrdersQuery = query(collectionGroup(firestore, 'orders'));


                // Execute queries in parallel
                const [
                    allOrdersSnap,
                    recentUsersSnap, 
                    activePromotionsSnap,
                    allOrderItemsSnap,
                    allProductsSnap
                ] = await Promise.all([
                    getDocs(allOrdersQuery),
                    getDocs(recentUsersQuery),
                    getDocs(activePromotionsQuery),
                    getDocs(allOrderItemsQuery),
                    getDocs(allProductsQuery)
                ]);

                // Process stats
                const allOrdersRaw = allOrdersSnap.docs.map(doc => doc.data() as Order);
                const validStatuses = ['pagado', 'preparando', 'enviado', 'entregado', 'completado'];
                const validOrders = allOrdersRaw.filter(order => order.status && validStatuses.includes(order.status.toLowerCase()));

                const recentOrders = validOrders
                    .filter(order => order.date >= sevenDaysAgoTimestamp);
                
                const weeklySales = recentOrders.reduce((sum, order) => sum + order.total, 0);
                
                setStats({
                    weeklySales: weeklySales,
                    newClients: recentUsersSnap.size,
                    orderCount: recentOrders.length
                });

                // Process active promotions
                const promos = activePromotionsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as WithId<Promotion>));
                setActivePromotions(promos);
                
                // Process best selling products
                const products = allProductsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as WithId<ProductData>));
                const productSales = new Map<string, { product: WithId<ProductData> | undefined, sales: number }>();
                
                validOrders.forEach(order => {
                    if(order.items && Array.isArray(order.items)){
                        order.items.forEach((item: any) => {
                             const pId = item.productId || item.id; 
                             if(pId){
                                const productInfo = products.find(p => p.id === pId);
                                if(productInfo){
                                    const currentSales = productSales.get(pId) || { product: productInfo, sales: 0 };
                                    productSales.set(pId, { ...currentSales, sales: currentSales.sales + item.quantity });
                                }
                             }
                        })
                    }
                });

                const sortedProducts = Array.from(productSales.values())
                    .filter(item => item.product)
                    .sort((a, b) => b.sales - a.sales)
                    .slice(0, 5) as { product: WithId<ProductData>, sales: number }[];
                
                setBestSellingProducts(sortedProducts);

            } catch (error) {
                console.error("Error fetching dashboard data:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [firestore, user]);


  return (
    <>
        <div className="flex items-center gap-4">
            <h1 className="font-semibold text-lg md:text-2xl">Resumen General</h1>
        </div>
        
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <KpiCard title="Ventas Semanales" value={formatCurrency(stats.weeklySales)} change="+25% vs la semana pasada" icon={AreaChart} color="text-green-500" isLoading={isLoading} />
            <KpiCard title="Nuevos Clientes" value={String(stats.newClients)} change="+5% vs la semana pasada" icon={Users} color="text-blue-500" isLoading={isLoading} />
            <KpiCard title="Pedidos" value={String(stats.orderCount)} change="-3% vs la semana pasada" icon={ShoppingBag} color="text-yellow-500" isLoading={isLoading} />
            <KpiCard title="Tasa de Conversión" value="3.2%" change="+8% vs la semana pasada" icon={BarChart} color="text-indigo-500" />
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
                             <div key={i} className="flex items-center gap-4">
                                <Skeleton className="h-16 w-16 flex-shrink-0 rounded-md" />
                                <div className="flex-grow space-y-2">
                                    <Skeleton className="h-4 w-3/4" />
                                    <Skeleton className="h-3 w-1/4" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : bestSellingProducts.length > 0 ? (
                    <div className="space-y-4">
                        {bestSellingProducts.map(({product, sales}) => (
                            <div key={product.id} className="flex items-center gap-4 group">
                                <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md border bg-muted">
                                    {product.imagePreview && (
                                        <Image
                                            src={product.imagePreview}
                                            alt={product.name}
                                            fill
                                            sizes="64px"
                                            className="object-cover"
                                        />
                                    )}
                                </div>
                                <div className="flex-grow">
                                    <p className="font-semibold text-sm truncate group-hover:text-primary transition-colors">
                                      <Link href={`/admin/products/editar/${product.id}`}>{product.name}</Link>
                                    </p>
                                    <p className="text-xs text-muted-foreground">{product.category1}</p>
                                    <p className="text-sm font-bold">{sales} <span className="font-normal text-xs">ventas</span></p>
                                </div>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8">
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => window.open(`/producto/${product.id}`, '_blank')}>Ver Producto</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => router.push(`/admin/products/editar/${product.id}`)}>Ver Estadísticas</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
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