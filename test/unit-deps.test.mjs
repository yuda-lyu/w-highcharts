import assert from 'assert'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { createRequire } from 'module'


let readJson = (...p) => JSON.parse(fs.readFileSync(path.resolve(...p), 'utf8'))


//dayjs由wsemi之相依提供, 本套件不另宣告(以統一版本), 但src仍直接匯入
describe('unit-deps', function() {

    it('package.json之各類相依皆未宣告dayjs及其外掛', function() {
        let pj = readJson('package.json')
        for (let k of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
            let names = Object.keys(pj[k] || {}).filter((n) => /^dayjs(\/|$|-)/.test(n))
            assert.deepStrictEqual(names, [], k)
        }
        assert.ok(pj.dependencies.wsemi, '須相依wsemi')
    })

    it('src直接匯入dayjs者, 其解析結果即wsemi宣告之dayjs', function() {
        //wsemi宣告dayjs於dependencies
        let fpw = fileURLToPath(import.meta.resolve('wsemi/package.json'))
        assert.ok(readJson(fpw).dependencies.dayjs, 'wsemi須宣告dayjs')

        //自src之檔解析與自wsemi解析, 須為同一份
        let fromSrc = createRequire(path.resolve('src', 'renderTimeTick.mjs')).resolve('dayjs')
        let fromWsemi = createRequire(fpw).resolve('dayjs')
        assert.strictEqual(fromSrc, fromWsemi)
    })

})
