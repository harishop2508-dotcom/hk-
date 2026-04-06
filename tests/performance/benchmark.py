"""Performance Benchmark Suite"""
import time, requests, statistics, concurrent.futures, sys

AI_URL = 'http://localhost:5001'
TEXTS  = ['I feel happy today','I am overwhelmed and stressed','Everything feels pointless','Great day, feeling energized','Anxious about upcoming events']

def bench_text(n=20):
    print(f"\nText Analysis Benchmark (n={n})")
    latencies = []
    for i in range(n):
        t0 = time.time()
        try:
            r = requests.post(f'{AI_URL}/analyze/text', json={'text':TEXTS[i%len(TEXTS)]}, timeout=10)
            if r.ok: latencies.append((time.time()-t0)*1000)
        except: pass
    if latencies:
        print(f"  Mean: {statistics.mean(latencies):.1f}ms | P95: {sorted(latencies)[int(.95*len(latencies))]:.1f}ms | Throughput: {1000/statistics.mean(latencies):.1f} req/s")

def bench_concurrent(w=5, n=4):
    print(f"\nConcurrent Load (workers={w}, each={n})")
    def req(i):
        try:
            t0=time.time(); r=requests.post(f'{AI_URL}/analyze/text',json={'text':TEXTS[i%5]},timeout=15)
            return (time.time()-t0)*1000, r.ok
        except: return None, False
    lats,ok = [],0
    with concurrent.futures.ThreadPoolExecutor(max_workers=w) as ex:
        for lat,success in ex.map(req, range(w*n)):
            if lat: lats.append(lat)
            if success: ok+=1
    print(f"  Success: {ok}/{w*n} | Mean: {statistics.mean(lats) if lats else 0:.1f}ms")

if __name__=='__main__':
    try:
        requests.get(f'{AI_URL}/health',timeout=2)
        bench_text(); bench_concurrent()
    except:
        print("⚠️  Start AI engine first: cd ai-engine && python app.py")
