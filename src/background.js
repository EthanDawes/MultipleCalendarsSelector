'use strict'

importScripts('utils.js')

const currentPackageVersion = chrome.runtime.getManifest().version
const storageIdForLastSeenPackageVersion = 'lastSeenPackageVersion'

function main() {
    chrome.runtime.onInstalled.addListener(function () {
        chrome.tabs.create({ url: googleCalendarUrl })
        chrome.declarativeContent.onPageChanged.removeRules(
            undefined,
            function () {
                chrome.declarativeContent.onPageChanged.addRules([
                    {
                        conditions: [
                            new chrome.declarativeContent.PageStateMatcher({
                                pageUrl: { hostContains: '' },
                            }),
                        ],
                        actions: [
                            new chrome.declarativeContent.ShowPageAction(),
                        ],
                    },
                ])
            }
        )
    })

    chrome.alarms.onAlarm.addListener(async (alarm) => {
        const tabs = await chrome.tabs.query({
            url: 'https://calendar.google.com/*',
        })
        getPresetsFromStorage(function (presets) {
            let presetIds = sortedPresetIds(presets)
            chrome.scripting.executeScript({
                target: { tabId: tabs[0].id },
                func: focusCalendars,
                args: [presetIds[1]], // Assumes my 'options' calendar is second
            })
            // TODO: set calendar group to be opened next if calendar tab not opened?
        })
    })

    checkForVersionUpgrade()
    checkAlarmState()
}

async function checkAlarmState() {
    // At the start of each day, re-enable "options" calendar so I don't forget when planning my day
    const alarm = await chrome.alarms.get('review-alarm')

    if (!alarm) {
        await chrome.alarms.create('review-alarm', {
            when: new Date().setHours(23, 0, 0, 0), // 11pm
            periodInMinutes: 24 * 60, // daily
        })
    }
}

function persistPackageVersion(versionToPersist, callback) {
    console.log('Persisting version ' + versionToPersist)
    chrome.storage.sync.set(
        { [storageIdForLastSeenPackageVersion]: versionToPersist },
        callback
    )
}

function checkForVersionUpgrade() {
    chrome.storage.sync.get(
        storageIdForLastSeenPackageVersion,
        function (data) {
            const lastSeenPackageVersion =
                data[storageIdForLastSeenPackageVersion]
            if (lastSeenPackageVersion !== currentPackageVersion) {
                persistPackageVersion(currentPackageVersion)
            }
        }
    )
}

main()
