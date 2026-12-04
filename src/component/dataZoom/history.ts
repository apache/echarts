/*
* Licensed to the Apache Software Foundation (ASF) under one
* or more contributor license agreements.  See the NOTICE file
* distributed with this work for additional information
* regarding copyright ownership.  The ASF licenses this file
* to you under the Apache License, Version 2.0 (the
* "License"); you may not use this file except in compliance
* with the License.  You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing,
* software distributed under the License is distributed on an
* "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
* KIND, either express or implied.  See the License for the
* specific language governing permissions and limitations
* under the License.
*/

import * as zrUtil from 'zrender/src/core/util';
import GlobalModel from '../../model/Global';
import DataZoomModel from './DataZoomModel';
import { makeInner } from '../../util/model';
import { DataZoomPayloadBatchItem } from './helper';

export type DataZoomStoreSnapshot = zrUtil.HashMap<DataZoomPayloadBatchItem, DataZoomModel['id']>;

type Store = {
    snapshots: DataZoomStoreSnapshot[]
};

const inner = makeInner<Store, GlobalModel>();

export function push(ecModel: GlobalModel, newSnapshot: DataZoomStoreSnapshot) {
    const storedSnapshots = getStoreSnapshots(ecModel);

    // If previous dataZoom can not be found,
    // complete an range with current range.
    newSnapshot.each(function (_, dataZoomId) {
        if (
            !zrUtil.find(storedSnapshots, function (storedSnapshot) {
                return !!storedSnapshot.get(dataZoomId);
            })
        ) {
            // No origin range set, create one by current range.
            const dataZoomModel = ecModel.queryComponents(
                {mainType: 'dataZoom', subType: 'select', id: dataZoomId}
            )[0] as DataZoomModel;
            if (dataZoomModel) {
                const percentRange = dataZoomModel.getPercentRange();
                storedSnapshots[0].set(dataZoomId, {
                    dataZoomId: dataZoomId,
                    start: percentRange[0],
                    end: percentRange[1]
                });
            }
        }
    });

    storedSnapshots.push(newSnapshot);
}

export function pop(ecModel: GlobalModel) {
    const storedSnapshots = getStoreSnapshots(ecModel);

    // When only the origin snapshot remains, there is nothing to undo.
    // Return an empty snapshot so callers do not dispatch a redundant
    // dataZoom action (see #21660).
    if (storedSnapshots.length <= 1) {
        return {};
    }

    const head = storedSnapshots[storedSnapshots.length - 1];
    storedSnapshots.pop();

    // Find top for all dataZoom.
    const snapshot: DataZoomStoreSnapshot = zrUtil.createHashMap();
    head.each(function (_, dataZoomId) {
        for (let i = storedSnapshots.length - 1; i >= 0; i--) {
            const batchItem = storedSnapshots[i].get(dataZoomId);
            if (batchItem) {
                snapshot.set(dataZoomId, batchItem);
                break;
            }
        }
    });

    return snapshot;
}

export function clear(ecModel: GlobalModel) {
    inner(ecModel).snapshots = null;
}

export function count(ecModel: GlobalModel) {
    return getStoreSnapshots(ecModel).length;
}

/**
 * History length of each dataZoom may be different.
 * this._history[0] is used to store origin range.
 */
function getStoreSnapshots(ecModel: GlobalModel) {
    const store = inner(ecModel);
    if (!store.snapshots) {
        store.snapshots = [zrUtil.createHashMap()];
    }
    return store.snapshots;
}
