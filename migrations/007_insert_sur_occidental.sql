-- ============================================================
-- Migración 007: Corredor Sur Occidental (Metrobús-Q) - Quito
-- Empresa operadora: Consorcio Corredor Sur Occidental
-- Ruta: Troncal T1 (Estación Seminario Mayor <-> Terminal Terrestre Quitumbe)
-- Reutiliza Estación Seminario Mayor y Terminal Terrestre Quitumbe.
-- ============================================================

-- 1. Insertar empresa concesionaria Consorcio Corredor Sur Occidental
INSERT OR IGNORE INTO empresas (ciudad_id, nombre, nombre_corto, slug, tipo, descripcion, estado) VALUES (1, 'Consorcio Corredor Sur Occidental', 'Sur Occidental', 'consorcio-corredor-sur-occidental', 'Consorcio Privado BRT', 'Consorcio concesionario encargado de la operación del Corredor Sur Occidental (Troncal Occidental del sistema Metrobús-Q) en Quito, a lo largo de la Av. Mariscal Sucre entre Seminario Mayor y la Terminal Terrestre Quitumbe.', 'activa');

-- 2. Insertar o actualizar ruta Troncal T1
INSERT INTO rutas (ciudad_id, empresa_id, nombre, nombre_corto, slug, origen, destino, tipo_ruta, primera_salida, ultima_salida, estado, descripcion, geometria_geojson) SELECT 1, e.id, 'Corredor Sur Occidental - Troncal T1 (Seminario Mayor - Quitumbe)', 'T1', 'sur-occidental-t1', 'Estación Seminario Mayor', 'Terminal Terrestre Quitumbe', 'Troncal BRT', '05:30', '23:20', 'activa', 'Línea troncal principal del Corredor Sur Occidental (Metrobús-Q) que recorre la Av. Mariscal Sucre conectando la Estación Seminario Mayor con la Terminal Terrestre Quitumbe, pasando por El Tejar, San Diego, La Magdalena y Chillogallo.', '{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"sentido":"sur","nombre":"Sentido Norte-Sur: Seminario Mayor ➔ Terminal Quitumbe","color":"#e11d48"},"geometry":{"type":"LineString","coordinates":[
[-78.5000335,-0.1973137],[-78.5000901,-0.1974535],[-78.5001814,-0.1975273],[-78.5001978,-0.1976205],
[-78.5002069,-0.1976898],[-78.5002072,-0.1976908],[-78.5002314,-0.1977804],[-78.5002329,-0.1977862],
[-78.5004551,-0.198627],[-78.5004681,-0.1986763],[-78.5004894,-0.1987417],[-78.5005003,-0.1987766],
[-78.5005047,-0.1987931],[-78.50091,-0.2000851],[-78.5009985,-0.2003472],[-78.5011017,-0.2005524],
[-78.5011389,-0.2006059],[-78.5011634,-0.2006369],[-78.5012774,-0.2009513],[-78.5013901,-0.2012846],
[-78.5014376,-0.2014194],[-78.5015953,-0.2017614],[-78.5016402,-0.2018499],[-78.5016985,-0.2019263],
[-78.5017401,-0.2019719],[-78.5017763,-0.2020061],[-78.5018051,-0.2020323],[-78.5018393,-0.2020477],
[-78.5018769,-0.2020692],[-78.5019534,-0.2021047],[-78.5020459,-0.2021496],[-78.5021451,-0.2021939],
[-78.5023348,-0.2022716],[-78.5023792,-0.2022864],[-78.5033105,-0.2025969],[-78.5034104,-0.2026291],
[-78.5035767,-0.2026797],[-78.5043883,-0.2029265],[-78.5044464,-0.2029436],[-78.5044856,-0.2029715],
[-78.504578,-0.203037],[-78.504723,-0.2031552],[-78.5050002,-0.2034759],[-78.5052376,-0.2037504],
[-78.5055799,-0.2040834],[-78.5056212,-0.2041268],[-78.5057884,-0.2042831],[-78.5059483,-0.204381],
[-78.5061612,-0.2044978],[-78.5066982,-0.2047707],[-78.5068055,-0.204813],[-78.5078152,-0.2052109],
[-78.5078642,-0.2052302],[-78.5083947,-0.2054449],[-78.5084514,-0.2054679],[-78.5088524,-0.2056697],
[-78.5090415,-0.2057674],[-78.5091424,-0.20582],[-78.5091702,-0.2058098],[-78.5092235,-0.2057902],
[-78.5093088,-0.2057767],[-78.5093951,-0.2057801],[-78.5094791,-0.2058003],[-78.5095341,-0.2058218],
[-78.5095512,-0.2058369],[-78.5096574,-0.2058958],[-78.5097746,-0.2059709],[-78.5098484,-0.206014],
[-78.5099212,-0.206046],[-78.5100086,-0.2060641],[-78.5100932,-0.2060797],[-78.5103836,-0.2061417],
[-78.5105008,-0.2061725],[-78.5108729,-0.2062697],[-78.5110274,-0.2062844],[-78.5119293,-0.2064129],
[-78.5123415,-0.206468],[-78.5124495,-0.2064747],[-78.5125648,-0.206482],[-78.5126705,-0.2064753],
[-78.512713,-0.206472],[-78.5127479,-0.2064579],[-78.5128134,-0.2064304],[-78.5128525,-0.2063975],
[-78.5128845,-0.2063659],[-78.5129055,-0.2063285],[-78.5129113,-0.2063158],[-78.5129241,-0.2062875],
[-78.5129363,-0.2062574],[-78.512941,-0.2062245],[-78.5129416,-0.2061638],[-78.5129276,-0.2061055],
[-78.5128995,-0.2060458],[-78.512865,-0.2060058],[-78.5128264,-0.2059656],[-78.512785,-0.2059373],
[-78.5127379,-0.2059118],[-78.5127054,-0.2058972],[-78.5126578,-0.2058812],[-78.5126056,-0.2058739],
[-78.5125581,-0.2058678],[-78.5125102,-0.2058633],[-78.51241,-0.2058599],[-78.5123528,-0.2058672],
[-78.5123055,-0.205886],[-78.5122398,-0.2059395],[-78.5122081,-0.2059778],[-78.5121775,-0.2060315],
[-78.5121573,-0.2061016],[-78.5121558,-0.2061637],[-78.5121602,-0.2062241],[-78.5121657,-0.2062836],
[-78.5121776,-0.2063462],[-78.512219,-0.2064435],[-78.5123361,-0.2066971],[-78.5129018,-0.2079311],
[-78.5158556,-0.2134066],[-78.5161053,-0.213732],[-78.5163588,-0.21406],[-78.5167004,-0.2144894],
[-78.5168643,-0.2147005],[-78.517106,-0.2149949],[-78.517189,-0.2150427],[-78.5172325,-0.2151001],
[-78.5174559,-0.2153884],[-78.5175111,-0.2154581],[-78.5175651,-0.2155263],[-78.5201812,-0.2186935],
[-78.5204188,-0.2189695],[-78.5206983,-0.2193285],[-78.5207354,-0.2194168],[-78.5207631,-0.2195164],
[-78.5207848,-0.219669],[-78.5207506,-0.2198836],[-78.5206763,-0.2202581],[-78.5206598,-0.2203503],
[-78.5206193,-0.2205765],[-78.5206161,-0.2206715],[-78.5206316,-0.2207649],[-78.5206936,-0.2210305],
[-78.5206985,-0.221047],[-78.5207524,-0.2212289],[-78.5211426,-0.2218432],[-78.5214443,-0.222511],
[-78.52152,-0.2226737],[-78.5215933,-0.2228273],[-78.5216327,-0.2229862],[-78.5216248,-0.2231583],
[-78.5215633,-0.2235933],[-78.5214778,-0.2241984],[-78.5214491,-0.2244695],[-78.5216405,-0.225114],
[-78.5216841,-0.2252375],[-78.5217373,-0.2254991],[-78.5219294,-0.2266478],[-78.521966,-0.2267642],
[-78.522013,-0.22691],[-78.5223248,-0.2273304],[-78.5224786,-0.2277387],[-78.5225962,-0.2281121],
[-78.522625,-0.2282034],[-78.5227093,-0.2285863],[-78.5228468,-0.2292105],[-78.5228975,-0.2294409],
[-78.5229607,-0.2297288],[-78.5230462,-0.2298708],[-78.5232747,-0.2301066],[-78.5233584,-0.2303114],
[-78.5236881,-0.2312431],[-78.5238012,-0.2315627],[-78.5238198,-0.2316153],[-78.5238738,-0.2317023],
[-78.5238834,-0.2317179],[-78.5239162,-0.2317709],[-78.5241972,-0.2322554],[-78.5242765,-0.232393],
[-78.5243124,-0.2324759],[-78.5243798,-0.2326551],[-78.5244348,-0.2328101],[-78.5244401,-0.2328591],
[-78.5244424,-0.2328992],[-78.5247088,-0.2339112],[-78.5248683,-0.2341904],[-78.5252392,-0.2347547],
[-78.5255324,-0.235131],[-78.5257216,-0.2353338],[-78.5258528,-0.2354745],[-78.5259951,-0.2355911],
[-78.5260666,-0.2356389],[-78.5261692,-0.2356823],[-78.5263413,-0.2357273],[-78.5268266,-0.2358541],
[-78.5268744,-0.2358889],[-78.5269189,-0.2359468],[-78.5270755,-0.2361228],[-78.5271751,-0.2362313],
[-78.5276861,-0.2366831],[-78.5280458,-0.2369943],[-78.5289498,-0.2377767],[-78.529124,-0.2379274],
[-78.5295566,-0.2383128],[-78.5300839,-0.2387689],[-78.5302065,-0.238895],[-78.5307523,-0.2395283],
[-78.5312887,-0.2401938],[-78.5320088,-0.2410529],[-78.5321064,-0.2411704],[-78.5321832,-0.2412934],
[-78.5323586,-0.2416382],[-78.5324092,-0.2417449],[-78.5324421,-0.241819],[-78.5325036,-0.2419597],
[-78.5328308,-0.2427148],[-78.533222,-0.2436374],[-78.5338279,-0.2450132],[-78.5339959,-0.2453514],
[-78.5343161,-0.2459373],[-78.534671,-0.246596],[-78.5347687,-0.2467716],[-78.5348338,-0.246857],
[-78.5350439,-0.2471327],[-78.5358757,-0.2481439],[-78.536602,-0.2490614],[-78.5366861,-0.2491572],
[-78.5372294,-0.2497692],[-78.5373623,-0.2498726],[-78.5374034,-0.2499196],[-78.5377016,-0.2502962],
[-78.5387255,-0.2515746],[-78.5391894,-0.2521901],[-78.5399032,-0.2532142],[-78.5405594,-0.2542508],
[-78.5408825,-0.2546781],[-78.5412321,-0.2550584],[-78.5422932,-0.2561256],[-78.5428362,-0.2566544],
[-78.5429555,-0.2567675],[-78.5432532,-0.2570523],[-78.5433677,-0.2571654],[-78.5438642,-0.2576551],
[-78.5443011,-0.2580895],[-78.5445644,-0.2583768],[-78.5446745,-0.2585191],[-78.544825,-0.2587225],
[-78.5452372,-0.2593368],[-78.5456282,-0.2598927],[-78.546055,-0.260378],[-78.5463011,-0.2606241],
[-78.5464034,-0.2607238],[-78.5467219,-0.2609861],[-78.5473236,-0.2614817],[-78.5474127,-0.2615575],
[-78.5477704,-0.2618886],[-78.547851,-0.2620004],[-78.5479854,-0.262122],[-78.5480892,-0.2622185],
[-78.5485926,-0.2627704],[-78.5489495,-0.263166],[-78.5492025,-0.2634559],[-78.549514,-0.2638275],
[-78.5497511,-0.2641177],[-78.5498023,-0.2641764],[-78.5499153,-0.264306],[-78.5507744,-0.2654957],
[-78.5509807,-0.2658438],[-78.551083,-0.2661011],[-78.551107,-0.2662622],[-78.5511885,-0.2665319],
[-78.5512314,-0.2667086],[-78.551251,-0.2668342],[-78.5513295,-0.2673358],[-78.5513509,-0.267536],
[-78.5513537,-0.2678565],[-78.5518202,-0.2704844],[-78.5519095,-0.2710459],[-78.5519578,-0.2711737],
[-78.5520828,-0.271934],[-78.5521765,-0.2725035],[-78.5523087,-0.2732759],[-78.5523137,-0.273479],
[-78.5525014,-0.2745384],[-78.5525589,-0.2749279],[-78.5525624,-0.2751708],[-78.5525545,-0.275264],
[-78.552546,-0.2753925],[-78.5524014,-0.276047],[-78.5524716,-0.2764609],[-78.5524773,-0.2765455],
[-78.5525286,-0.2769915],[-78.5526493,-0.2777166],[-78.5528128,-0.2788369],[-78.5528432,-0.2789691],
[-78.5530081,-0.2794808],[-78.5530872,-0.2797069],[-78.5531351,-0.2798402],[-78.5531638,-0.2799185],
[-78.5531779,-0.2799569],[-78.5532485,-0.2802484],[-78.5532719,-0.2804112],[-78.5534882,-0.2809169],
[-78.5540325,-0.2819798],[-78.5542008,-0.2823033],[-78.5542957,-0.2825297],[-78.5543689,-0.2827089],
[-78.5544023,-0.2829098],[-78.554436,-0.2830267],[-78.5545079,-0.2831754],[-78.555756,-0.2856136],
[-78.5560759,-0.2863027],[-78.5574539,-0.2895554],[-78.558277,-0.2915737],[-78.5583515,-0.2917583],
[-78.5583729,-0.2918139],[-78.5583759,-0.2918456],[-78.5583588,-0.291874],[-78.558334,-0.2919154],
[-78.558304,-0.2919287],[-78.5582041,-0.2919732],[-78.556808,-0.2925243],[-78.5565757,-0.2926459],
[-78.5564344,-0.2927546],[-78.5562852,-0.2928891],[-78.5561939,-0.2930056],[-78.5561036,-0.2931228],
[-78.5559747,-0.2933551],[-78.555804,-0.2938181],[-78.5556961,-0.2941106],[-78.555533,-0.2945533],
[-78.5555992,-0.294572],[-78.5556494,-0.2945852],[-78.5557105,-0.2946257],[-78.5558242,-0.2947011],
[-78.5558964,-0.2948169],[-78.5563283,-0.2949353],[-78.5562285,-0.2950659],[-78.5561338,-0.2951637],
[-78.5557889,-0.2955111]
]}},{"type":"Feature","properties":{"sentido":"norte","nombre":"Sentido Sur-Norte: Terminal Quitumbe ➔ Seminario Mayor","color":"#0284c7"},"geometry":{"type":"LineString","coordinates":[
[-78.5557889,-0.2955111],[-78.5561338,-0.2951637],[-78.5562285,-0.2950659],[-78.5563283,-0.2949353],
[-78.5558964,-0.2948169],[-78.5558242,-0.2947011],[-78.5557105,-0.2946257],[-78.5556494,-0.2945852],
[-78.5555992,-0.294572],[-78.555533,-0.2945533],[-78.5556961,-0.2941106],[-78.555804,-0.2938181],
[-78.5559747,-0.2933551],[-78.5561036,-0.2931228],[-78.5561939,-0.2930056],[-78.5562852,-0.2928891],
[-78.5564344,-0.2927546],[-78.5565757,-0.2926459],[-78.556808,-0.2925243],[-78.5582041,-0.2919732],
[-78.558304,-0.2919287],[-78.558334,-0.2919154],[-78.5583112,-0.2918615],[-78.5580334,-0.2912245],
[-78.5573697,-0.2895959],[-78.5560205,-0.2863803],[-78.5556809,-0.2856596],[-78.5543994,-0.2832171],
[-78.5543555,-0.2831147],[-78.5543101,-0.2829125],[-78.5542815,-0.2827251],[-78.5542458,-0.2825548],
[-78.5539707,-0.2820016],[-78.5534436,-0.2809273],[-78.5532426,-0.2804264],[-78.5530559,-0.2799636],
[-78.5527241,-0.2789969],[-78.5527138,-0.2789183],[-78.5524433,-0.2772777],[-78.5523487,-0.2765593],
[-78.5523422,-0.2764636],[-78.5523665,-0.2761615],[-78.5524014,-0.276047],[-78.552546,-0.2753925],
[-78.5525545,-0.275264],[-78.5525624,-0.2751708],[-78.5525589,-0.2749279],[-78.5525014,-0.2745384],
[-78.5523137,-0.273479],[-78.5522579,-0.2732579],[-78.5522195,-0.2730531],[-78.552025,-0.2720168],
[-78.5520152,-0.2719439],[-78.5519133,-0.2711833],[-78.5519095,-0.2710459],[-78.5518202,-0.2704844],
[-78.5513537,-0.2678565],[-78.5512915,-0.2675294],[-78.55121,-0.2670185],[-78.5511862,-0.2668438],
[-78.551107,-0.2662622],[-78.551083,-0.2661011],[-78.5509807,-0.2658438],[-78.5507744,-0.2654957],
[-78.5499153,-0.264306],[-78.5498023,-0.2641764],[-78.5497511,-0.2641177],[-78.549514,-0.2638275],
[-78.5492025,-0.2634559],[-78.5489495,-0.263166],[-78.5485926,-0.2627704],[-78.5480892,-0.2622185],
[-78.5479854,-0.262122],[-78.547851,-0.2620004],[-78.5476947,-0.2618772],[-78.547391,-0.2616092],
[-78.5468616,-0.2611871],[-78.5466852,-0.2610358],[-78.5463651,-0.2607611],[-78.5462472,-0.2606483],
[-78.5457705,-0.260144],[-78.5454727,-0.2597629],[-78.5447628,-0.2587009],[-78.5446399,-0.2585464],
[-78.5445326,-0.258418],[-78.5442303,-0.2580964],[-78.5434234,-0.2573005],[-78.5433306,-0.2572045],
[-78.5432016,-0.2570703],[-78.5429219,-0.2567999],[-78.5427994,-0.2566845],[-78.5412797,-0.25521],
[-78.5409539,-0.2548509],[-78.5407292,-0.2545861],[-78.5404922,-0.2542505],[-78.5401723,-0.2537602],
[-78.5395419,-0.2527836],[-78.5391479,-0.25223],[-78.5389472,-0.2519479],[-78.538667,-0.2515996],
[-78.5376108,-0.2503687],[-78.5373138,-0.2500226],[-78.5372972,-0.2500027],[-78.5368045,-0.249413],
[-78.536613,-0.2492031],[-78.5365309,-0.2491173],[-78.5353755,-0.2477611],[-78.5349515,-0.2472008],
[-78.5346762,-0.2468133],[-78.5345259,-0.2465447],[-78.5343113,-0.2460722],[-78.5340746,-0.2455981],
[-78.5339483,-0.2453736],[-78.533847,-0.2452288],[-78.533692,-0.2448972],[-78.5325579,-0.2422708],
[-78.5324344,-0.2419871],[-78.532377,-0.2418552],[-78.5323445,-0.2417719],[-78.5323012,-0.2416602],
[-78.5321291,-0.2412982],[-78.5320573,-0.2411931],[-78.5317699,-0.2408412],[-78.5316166,-0.2406535],
[-78.5312579,-0.2402166],[-78.5307161,-0.2395607],[-78.530198,-0.2389478],[-78.530071,-0.2388167],
[-78.5295323,-0.2383449],[-78.5291023,-0.2379641],[-78.528926,-0.2378136],[-78.5279676,-0.2369956],
[-78.5272286,-0.2363559],[-78.5270248,-0.2361987],[-78.5269348,-0.2361752],[-78.5268448,-0.2361823],
[-78.526721,-0.2361357],[-78.5264272,-0.2360537],[-78.5249795,-0.235696],[-78.5249069,-0.2356764],
[-78.5248679,-0.2356576],[-78.5248018,-0.2355897],[-78.5246652,-0.2354099],[-78.524604,-0.2353293],
[-78.5245487,-0.2352566],[-78.5244633,-0.2351441],[-78.5242462,-0.2349631],[-78.5240075,-0.2346553],
[-78.5239645,-0.2346005],[-78.523919,-0.2345424],[-78.5238936,-0.2344162],[-78.5238228,-0.2343621],
[-78.5236083,-0.2341677],[-78.5235411,-0.2340985],[-78.5234778,-0.2339739],[-78.5234585,-0.2338862],
[-78.5234692,-0.233811],[-78.523464,-0.2336934],[-78.5233715,-0.2327179],[-78.5233914,-0.2324695],
[-78.5234327,-0.2322278],[-78.5234407,-0.2321811],[-78.5234627,-0.2320527],[-78.5234624,-0.2319698],
[-78.5234619,-0.2318367],[-78.5232775,-0.2306873],[-78.5231781,-0.2304155],[-78.5230517,-0.2301843],
[-78.5229803,-0.2300716],[-78.5227633,-0.2299613],[-78.5225505,-0.2298498],[-78.5224628,-0.2297749],
[-78.5223746,-0.2296861],[-78.5221382,-0.2294132],[-78.5221021,-0.2293214],[-78.5220863,-0.229279],
[-78.5220759,-0.2292463],[-78.5220712,-0.2292263],[-78.5220414,-0.2291083],[-78.5220595,-0.228938],
[-78.5223569,-0.228038],[-78.5223877,-0.2279054],[-78.522395,-0.2277572],[-78.5223353,-0.2275361],
[-78.5220533,-0.227029],[-78.5220111,-0.2269279],[-78.5219574,-0.2268257],[-78.5219117,-0.2267467],
[-78.5217668,-0.2266729],[-78.5217054,-0.2266475],[-78.521226,-0.2263065],[-78.5210986,-0.2262535],
[-78.5210426,-0.226216],[-78.5206521,-0.2259545],[-78.5206541,-0.225939],[-78.5206675,-0.2259205],
[-78.5210493,-0.2252554],[-78.5213996,-0.2246548],[-78.5214303,-0.2246044],[-78.5214195,-0.2245526],
[-78.521422,-0.2244952],[-78.5211526,-0.2240219],[-78.5211291,-0.2239806],[-78.5211105,-0.223949],
[-78.520811,-0.2234134],[-78.5207963,-0.2233871],[-78.5207839,-0.2233666],[-78.5206895,-0.2232098],
[-78.5206741,-0.2231832],[-78.5206652,-0.2231665],[-78.5205155,-0.2228831],[-78.520499,-0.2228518],
[-78.5204851,-0.222826],[-78.5203801,-0.2226322],[-78.520368,-0.2226032],[-78.5203545,-0.2225782],
[-78.5203392,-0.2225487],[-78.5201267,-0.2221387],[-78.5201126,-0.2221116],[-78.5201034,-0.2220953],
[-78.5198284,-0.2216085],[-78.5198555,-0.2215947],[-78.5204257,-0.2213045],[-78.5204861,-0.2212718],
[-78.5205665,-0.2212327],[-78.5206155,-0.2211985],[-78.5206389,-0.2211778],[-78.5206603,-0.221147],
[-78.5206555,-0.2210787],[-78.5205814,-0.2208721],[-78.5205546,-0.2206134],[-78.5205777,-0.2204435],
[-78.5205911,-0.2203562],[-78.5206011,-0.2202906],[-78.5206899,-0.2199021],[-78.5206755,-0.2197327],
[-78.5206691,-0.2196422],[-78.5206519,-0.2195407],[-78.5206259,-0.2194399],[-78.5203611,-0.2190647],
[-78.5200953,-0.2187691],[-78.5192428,-0.2176763],[-78.5174456,-0.2155959],[-78.5173309,-0.2154432],
[-78.517101,-0.2151606],[-78.5170864,-0.2151427],[-78.5170779,-0.2150532],[-78.5168172,-0.2147449],
[-78.5166416,-0.2145393],[-78.5163599,-0.2141572],[-78.5163126,-0.2140934],[-78.5160573,-0.2137614],
[-78.5158132,-0.2134388],[-78.5144112,-0.2107616],[-78.5128645,-0.2079564],[-78.512574,-0.2074272],
[-78.5125233,-0.2073456],[-78.512086,-0.2068891],[-78.5117785,-0.2066728],[-78.5114424,-0.2064958],
[-78.5110348,-0.2063819],[-78.5106594,-0.2062914],[-78.5101568,-0.2061934],[-78.5099667,-0.2061563],
[-78.5097838,-0.2061364],[-78.5096452,-0.206132],[-78.5094804,-0.2061499],[-78.5093903,-0.2061784],
[-78.5092684,-0.2061883],[-78.5091647,-0.206189],[-78.5091135,-0.2061756],[-78.5090713,-0.206144],
[-78.509017,-0.206084],[-78.5090073,-0.2060625],[-78.5089331,-0.2059142],[-78.5089183,-0.2058829],
[-78.5088124,-0.2057714],[-78.5086264,-0.2056586],[-78.5083564,-0.2055378],[-78.5077783,-0.2053122],
[-78.506756,-0.2049134],[-78.5066886,-0.2048871],[-78.5065908,-0.2048434],[-78.5061786,-0.2046472],
[-78.5060574,-0.2045772],[-78.5060017,-0.2045451],[-78.5058323,-0.2044383],[-78.5057,-0.2043498],
[-78.5056479,-0.2043116],[-78.5055969,-0.2042703],[-78.5054896,-0.2041666],[-78.5050687,-0.2037455],
[-78.5046524,-0.2032994],[-78.5045333,-0.2031717],[-78.5044015,-0.2030485],[-78.5043623,-0.2030267],
[-78.5043119,-0.2029988],[-78.5042472,-0.202982],[-78.5040363,-0.2029216],[-78.5036389,-0.2027983],
[-78.503415,-0.2028576],[-78.5031841,-0.2029296],[-78.5029101,-0.2030134],[-78.5028551,-0.2030302],
[-78.5028108,-0.2030425],[-78.5019336,-0.2032862],[-78.5018633,-0.2033057],[-78.5018346,-0.2032165],
[-78.5015939,-0.2024773],[-78.5015836,-0.2024453],[-78.5012761,-0.2014858],[-78.5010654,-0.2008683],
[-78.5009235,-0.2004622],[-78.5007353,-0.1999459],[-78.5006331,-0.1995138],[-78.50047,-0.1990951],
[-78.5003957,-0.1988407],[-78.5003867,-0.1988078],[-78.5003688,-0.1987453],[-78.5003467,-0.1986799],
[-78.5002357,-0.1983506],[-78.5001274,-0.1980292],[-78.5000686,-0.1978587],[-78.5000383,-0.197765],
[-78.5000239,-0.1977269],[-78.4999993,-0.1976618],[-78.5000215,-0.1974934],[-78.4999839,-0.1973633],
[-78.4996312,-0.1963307]
]}}]}' FROM empresas e WHERE e.slug = 'consorcio-corredor-sur-occidental' ON CONFLICT(slug) DO UPDATE SET empresa_id=excluded.empresa_id, nombre=excluded.nombre, nombre_corto=excluded.nombre_corto, origen=excluded.origen, destino=excluded.destino, tipo_ruta=excluded.tipo_ruta, primera_salida=excluded.primera_salida, ultima_salida=excluded.ultima_salida, estado=excluded.estado, descripcion=excluded.descripcion, geometria_geojson=excluded.geometria_geojson, actualizado_en=CURRENT_TIMESTAMP;

-- 3. Insertar 35 paradas físicas del Corredor Sur Occidental
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-uce_s', 'Universidad Central (Sur Occidental)', 'uio-so-universidad-central-sur', 'estacion', -0.1996592, -78.5007752, 1, 'Conexión Metro Universidad Central', NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-uce_n', 'Universidad Central (Sur Occidental)', 'uio-so-universidad-central-norte', 'estacion', -0.1995138, -78.5006331, 1, 'Conexión Metro Universidad Central', NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-ies_s', 'Hospital IESS', 'uio-so-hospital-iess-sur', 'estacion', -0.2044978, -78.5061612, 0, 'Hospital Carlos Andrade Marín', NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-ies_n', 'Hospital IESS', 'uio-so-hospital-iess-norte', 'estacion', -0.2044383, -78.5058323, 0, 'Hospital Carlos Andrade Marín', NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-tej_s', 'El Tejar', 'uio-so-el-tejar-sur', 'estacion', -0.2147005, -78.5168643, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-tej_n', 'El Tejar', 'uio-so-el-tejar-norte', 'estacion', -0.2141572, -78.5163599, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-srq_s', 'San Roque', 'uio-so-san-roque-sur', 'estacion', -0.2210305, -78.5206936, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-sdi_s', 'San Diego', 'uio-so-san-diego-sur', 'estacion', -0.2273304, -78.5223248, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-sdi_n', 'San Diego', 'uio-so-san-diego-norte', 'estacion', -0.227029, -78.5220533, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-dpu_s', 'Dos Puentes', 'uio-so-dos-puentes-sur', 'estacion', -0.2326551, -78.5243798, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-dpu_n', 'Dos Puentes', 'uio-so-dos-puentes-norte', 'estacion', -0.2346553, -78.5240075, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-mas_s', 'La Mascota', 'uio-so-la-mascota-sur', 'estacion', -0.2366831, -78.5276861, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-mas_n', 'La Mascota', 'uio-so-la-mascota-norte', 'estacion', -0.2363559, -78.5272286, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-mag_s', 'La Magdalena', 'uio-so-la-magdalena-sur', 'estacion', -0.2410529, -78.5320088, 1, 'Cercanía Metro La Magdalena', NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-mag_n', 'La Magdalena', 'uio-so-la-magdalena-norte', 'estacion', -0.2406535, -78.5316166, 1, 'Cercanía Metro La Magdalena', NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-pin_s', 'El Pintado', 'uio-so-el-pintado-sur', 'estacion', -0.2459373, -78.5343161, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-pin_n', 'El Pintado', 'uio-so-el-pintado-norte', 'estacion', -0.2455981, -78.5340746, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-ang_s', 'Alonso de Angulo', 'uio-so-alonso-de-angulo-sur', 'estacion', -0.2497692, -78.5372294, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-ang_n', 'Alonso de Angulo', 'uio-so-alonso-de-angulo-norte', 'estacion', -0.249413, -78.5368045, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-san_s', 'Santiago', 'uio-so-santiago-sur', 'estacion', -0.2532142, -78.5399032, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-san_n', 'Santiago', 'uio-so-santiago-norte', 'estacion', -0.2527836, -78.5395419, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-bil_s', 'Biloxi', 'uio-so-biloxi-sur', 'estacion', -0.2576551, -78.5438642, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-bil_n', 'Biloxi', 'uio-so-biloxi-norte', 'estacion', -0.2573005, -78.5434234, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-me2_s', 'Mena 2', 'uio-so-mena-2-sur', 'estacion', -0.2614817, -78.5473236, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-me2_n', 'Mena 2', 'uio-so-mena-2-norte', 'estacion', -0.2611871, -78.5468616, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-sba_s', 'Santa Bárbara', 'uio-so-santa-barbara-sur', 'estacion', -0.2673358, -78.5513295, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-sba_n', 'Santa Bárbara', 'uio-so-santa-barbara-norte', 'estacion', -0.2670185, -78.55121, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-sri_s', 'Santa Rita', 'uio-so-santa-rita-sur', 'estacion', -0.2725035, -78.5521765, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-sri_n', 'Santa Rita', 'uio-so-santa-rita-norte', 'estacion', -0.2720168, -78.552025, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-chi_s', 'Chillogallo', 'uio-so-chillogallo-sur', 'estacion', -0.2788369, -78.5528128, 0, 'Sector Chillogallo', NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-chi_n', 'Chillogallo', 'uio-so-chillogallo-norte', 'estacion', -0.2789183, -78.5527138, 0, 'Sector Chillogallo', NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-fun_s', 'Fundeporte', 'uio-so-fundeporte-sur', 'estacion', -0.2823033, -78.5542008, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-fun_n', 'Fundeporte', 'uio-so-fundeporte-norte', 'estacion', -0.2820016, -78.5539707, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-hca_s', 'La Hacienda El Carmen', 'uio-so-hacienda-el-carmen-sur', 'estacion', -0.2915737, -78.558277, 0, NULL, NULL);
INSERT OR IGNORE INTO paradas (ciudad_id, codigo, nombre, slug, tipo_parada, latitud, longitud, conexion_metro, transferencia, descripcion) VALUES (1, 'uio-so-hca_n', 'La Hacienda El Carmen', 'uio-so-hacienda-el-carmen-norte', 'estacion', -0.2912245, -78.5580334, 0, NULL, NULL);

-- 4. Asociar paradas ordenadas a sur-occidental-t1
-- sur-occidental-t1 (sur): 20 paradas
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 1, 1, NULL, 'Terminal Norte Corredor Sur Occidental (Conexión Central Norte y Metro)' FROM rutas r JOIN paradas p ON p.slug = 'uio-cn-seminario-mayor-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 2, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-universidad-central-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 3, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-hospital-iess-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 4, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-el-tejar-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 5, 0, 'Parada Sentido Norte-Sur (Av. Mariscal Sucre)', NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-san-roque-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 6, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-san-diego-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 7, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-dos-puentes-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 8, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-la-mascota-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 9, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-la-magdalena-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 10, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-el-pintado-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 11, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-alonso-de-angulo-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 12, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-santiago-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 13, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-biloxi-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 14, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-mena-2-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 15, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-santa-barbara-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 16, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-santa-rita-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 17, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-chillogallo-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 18, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-fundeporte-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 19, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-hacienda-el-carmen-sur' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'sur', 20, 1, NULL, 'Terminal Sur (Llegada / Conexión Metro Quitumbe, Trolebús y Ecovía)' FROM rutas r JOIN paradas p ON p.slug = 'uio-trole-terminal-quitumbe' WHERE r.slug = 'sur-occidental-t1';

-- sur-occidental-t1 (norte): 19 paradas
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 1, 1, NULL, 'Terminal Sur (Salida / Conexión Metro Quitumbe, Trolebús y Ecovía)' FROM rutas r JOIN paradas p ON p.slug = 'uio-trole-terminal-quitumbe' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 2, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-hacienda-el-carmen-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 3, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-fundeporte-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 4, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-chillogallo-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 5, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-santa-rita-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 6, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-santa-barbara-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 7, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-mena-2-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 8, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-biloxi-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 9, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-santiago-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 10, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-alonso-de-angulo-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 11, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-el-pintado-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 12, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-la-magdalena-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 13, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-la-mascota-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 14, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-dos-puentes-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 15, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-san-diego-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 16, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-el-tejar-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 17, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-hospital-iess-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 18, 0, NULL, NULL FROM rutas r JOIN paradas p ON p.slug = 'uio-so-universidad-central-norte' WHERE r.slug = 'sur-occidental-t1';
INSERT OR REPLACE INTO ruta_parada (ruta_id, parada_id, sentido, orden, es_terminal, sentido_unico, observaciones) SELECT r.id, p.id, 'norte', 19, 1, NULL, 'Terminal Norte Corredor Sur Occidental (Conexión Central Norte y Metro)' FROM rutas r JOIN paradas p ON p.slug = 'uio-cn-seminario-mayor-norte' WHERE r.slug = 'sur-occidental-t1';
